import { PrivateStorage, chunkBytes, sealChunk, openChunk } from "./private-storage";
import type { AppBindings } from "../types";
export type TaskRow = {
  id: string;
  kind: "account_export" | "research";
  entity_id: string;
  account_id: string;
  step: string;
  attempts: number;
  lease_token: string;
  result_json: string | null;
};
export class DurableTasks {
  constructor(private db: D1Database) {}
  async enqueue(kind: TaskRow["kind"], entityId: string, accountId: string): Promise<void> {
    const now = new Date().toISOString();
    await this.db
      .prepare(
        "INSERT OR IGNORE INTO durable_tasks(id,kind,entity_id,account_id,next_attempt_at,created_at,updated_at) VALUES(?1,?2,?3,?4,?5,?5,?5)",
      )
      .bind(crypto.randomUUID(), kind, entityId, accountId, now)
      .run();
  }
  async claim(): Promise<TaskRow | null> {
    const now = new Date();
    const token = crypto.randomUUID();
    // A provider call whose outcome was lost must never be silently repeated.
    await this.db
      .prepare(
        "UPDATE durable_tasks SET status='reconciliation_required',error_code='provider_outcome_unknown',lease_token=NULL WHERE status='running' AND lease_until<?1 AND step='provider_started'",
      )
      .bind(now.toISOString())
      .run();
    await this.db
      .prepare(
        "UPDATE durable_tasks SET status='failed',error_code='retry_limit_exhausted',lease_token=NULL,lease_until=NULL WHERE status='running' AND lease_until<?1 AND attempts>=5 AND step<>'provider_started'",
      )
      .bind(now.toISOString())
      .run();
    return this.db
      .prepare(
        `UPDATE durable_tasks SET status='running',attempts=attempts+1,lease_token=?1,lease_until=?2,updated_at=?3
 WHERE id=(SELECT id FROM durable_tasks WHERE ((status='queued' AND next_attempt_at<=?3) OR (status='running' AND lease_until<?3 AND step<>'provider_started')) AND attempts<5 ORDER BY next_attempt_at LIMIT 1)
 RETURNING *`,
      )
      .bind(token, new Date(now.getTime() + 300000).toISOString(), now.toISOString())
      .first<TaskRow>();
  }
  async checkpoint(task: TaskRow, step: string, result: unknown = null): Promise<void> {
    const r = await this.db
      .prepare(
        "UPDATE durable_tasks SET step=?1,result_json=?2,updated_at=?3 WHERE id=?4 AND status='running' AND lease_token=?5 AND lease_until>?3",
      )
      .bind(step, JSON.stringify(result), new Date().toISOString(), task.id, task.lease_token)
      .run();
    if (r.meta.changes !== 1) throw new Error("task_lease_lost");
    task.step = step;
    task.result_json = JSON.stringify(result);
  }
  async complete(task: TaskRow, result: unknown): Promise<void> {
    const r = await this.db
      .prepare(
        "UPDATE durable_tasks SET status='completed',result_json=?1,lease_token=NULL,lease_until=NULL,updated_at=?2 WHERE id=?3 AND lease_token=?4 AND status='running' AND lease_until>?2",
      )
      .bind(JSON.stringify(result), new Date().toISOString(), task.id, task.lease_token)
      .run();
    if (r.meta.changes !== 1) throw new Error("task_lease_lost");
  }
  async park(task: TaskRow, reason: string): Promise<void> {
    await this.db
      .prepare(
        "UPDATE durable_tasks SET status='reconciliation_required',error_code=?1,lease_token=NULL,lease_until=NULL WHERE id=?2 AND lease_token=?3 AND status='running'",
      )
      .bind(reason, task.id, task.lease_token)
      .run();
  }
  async retry(task: TaskRow): Promise<void> {
    const unknown = task.step === "provider_started";
    const failed = task.attempts >= 5;
    const now = new Date();
    await this.db
      .prepare(
        "UPDATE durable_tasks SET status=?1,error_code=?2,next_attempt_at=?3,lease_token=NULL,lease_until=NULL,updated_at=?4 WHERE id=?5 AND lease_token=?6 AND status='running'",
      )
      .bind(
        unknown ? "reconciliation_required" : failed ? "failed" : "queued",
        unknown ? "provider_outcome_unknown" : "task_execution_failed",
        new Date(now.getTime() + Math.min(3600, 30 * 2 ** task.attempts) * 1000).toISOString(),
        now.toISOString(),
        task.id,
        task.lease_token,
      )
      .run();
  }
}
// A minimal uncompressed ZIP: deterministic entries, UTF-8 names, CRC32, no external executable.
export const makeZip = (name: string, content: Uint8Array): Uint8Array => {
  const filename = new TextEncoder().encode(name);
  let crc = 0xffffffff;
  for (const byte of content) {
    crc ^= byte;
    for (let i = 0; i < 8; i++) crc = (crc >>> 1) ^ (crc & 1 ? 0xedb88320 : 0);
  }
  crc = (crc ^ 0xffffffff) >>> 0;
  const local = new Uint8Array(30 + filename.length + content.length);
  const a = new DataView(local.buffer);
  a.setUint32(0, 0x04034b50, true);
  a.setUint16(4, 20, true);
  a.setUint16(6, 0x800, true);
  a.setUint32(14, crc, true);
  a.setUint32(18, content.length, true);
  a.setUint32(22, content.length, true);
  a.setUint16(26, filename.length, true);
  local.set(filename, 30);
  local.set(content, 30 + filename.length);
  const central = new Uint8Array(46 + filename.length);
  const b = new DataView(central.buffer);
  b.setUint32(0, 0x02014b50, true);
  b.setUint16(4, 20, true);
  b.setUint16(6, 20, true);
  b.setUint16(8, 0x800, true);
  b.setUint32(16, crc, true);
  b.setUint32(20, content.length, true);
  b.setUint32(24, content.length, true);
  b.setUint16(28, filename.length, true);
  central.set(filename, 46);
  const end = new Uint8Array(22);
  const c = new DataView(end.buffer);
  c.setUint32(0, 0x06054b50, true);
  c.setUint16(8, 1, true);
  c.setUint16(10, 1, true);
  c.setUint32(12, central.length, true);
  c.setUint32(16, local.length, true);
  const out = new Uint8Array(local.length + central.length + 22);
  out.set(local);
  out.set(central, local.length);
  out.set(end, local.length + central.length);
  return out;
};
export const executeAccountExport = async (
  task: TaskRow,
  tasks: DurableTasks,
  env: AppBindings["Bindings"],
): Promise<void> => {
  if (!env.PRIVATE_FILES || !env.AUTH_ENCRYPTION_KEY) throw new Error("storage_unavailable");
  const account = await env.DB.prepare(
    "SELECT id,telegram_user_id,display_name,telegram_username,created_at,status FROM accounts WHERE id=?1 AND status='active'",
  )
    .bind(task.account_id)
    .first();
  if (!account) throw new Error("account_unavailable");
  const snapshotKey = `exports/${task.account_id}/${task.entity_id}/snapshot`;
  let saved = await env.PRIVATE_FILES.get(snapshotKey);
  if (!saved) {
    const sections: Record<string, unknown> = {
      account,
      generatedAt: new Date().toISOString(),
      formatVersion: 1,
    };
    // Explicit projections avoid exporting session tokens, TOTP, encryption keys, internal prompts or other tenants.
    const queries: Record<string, string> = {
      settings:
        "SELECT locale,notifications_enabled,security_alerts_enabled FROM account_settings WHERE account_id=?1",
      consents:
        "SELECT consent_type,document_version,granted,recorded_at FROM account_consents WHERE account_id=?1",
      conversations:
        "SELECT id,title,model_name,status,created_at,updated_at FROM ai_conversations WHERE account_id=?1",
      messages:
        "SELECT id,conversation_id,role,content,status,created_at FROM ai_messages WHERE account_id=?1",
      memory: "SELECT * FROM ai_memories WHERE account_id=?1",
      ledger: "SELECT * FROM financial_ledger_entries WHERE account_id=?1",
      researchProjects:
        "SELECT id,title,description,locale,status,created_at FROM research_projects WHERE account_id=?1",
      researchNotes:
        "SELECT project_id,title,content,created_at FROM research_notes WHERE account_id=?1",
      researchReports:
        "SELECT report_id,version,content_markdown,created_at FROM research_report_versions WHERE account_id=?1",
      files:
        "SELECT id,purpose,name,media_type,status,expected_bytes,expires_at FROM private_files WHERE account_id=?1",
    };
    for (const [name, query] of Object.entries(queries)) {
      const rows = await env.DB.prepare(query + " LIMIT 10001")
        .bind(task.account_id)
        .all();
      if (rows.results.length > 10000) throw new Error("export_requires_pagination");
      sections[name] = rows.results;
    }
    const json = new TextEncoder().encode(JSON.stringify(sections));
    if (json.length > 20 * 1024 * 1024) throw new Error("export_size_limit");
    await env.PRIVATE_FILES.put(
      snapshotKey,
      await sealChunk(
        makeZip("account.json", json),
        env.AUTH_ENCRYPTION_KEY,
        task.account_id,
        task.entity_id,
        0,
      ),
      { onlyIf: { etagDoesNotMatch: "*" } },
    );
    saved = await env.PRIVATE_FILES.get(snapshotKey);
  }
  if (!saved) throw new Error("export_snapshot_unavailable");
  const bytes = await openChunk(
    await saved.arrayBuffer(),
    env.AUTH_ENCRYPTION_KEY,
    task.account_id,
    task.entity_id,
    0,
  );
  const storage = new PrivateStorage(env.DB, env.PRIVATE_FILES, env.AUTH_ENCRYPTION_KEY);
  let fileId: string;
  if (task.step === "file_created" && task.result_json) {
    fileId = (JSON.parse(task.result_json) as { fileId: string }).fileId;
  } else {
    const file = await storage.create(
      task.account_id,
      {
        purpose: "account_export",
        name: "yuristim-account.zip",
        mediaType: "application/zip",
        bytes: bytes.length,
      },
      24,
      task.entity_id,
    );
    fileId = file.id;
    await tasks.checkpoint(task, "file_created", { fileId });
  }
  // An immutable encrypted snapshot makes every retry write the same plaintext chunks.
  const existing = await storage.file(task.account_id, fileId);
  if (existing.status !== "ready")
    for (let offset = 0; offset < bytes.length; offset += chunkBytes)
      await storage.put(
        task.account_id,
        fileId,
        offset / chunkBytes,
        bytes.slice(offset, offset + chunkBytes),
      );
  // Only this trusted generator can promote its own ZIP; arbitrary user binaries stay quarantined.
  await env.DB.prepare(
    "UPDATE private_files SET status='ready' WHERE id=?1 AND account_id=?2 AND purpose='account_export'",
  )
    .bind(fileId, task.account_id)
    .run();
  await tasks.complete(task, { fileId, expiresInHours: 24 });
  await env.DB.prepare(
    "UPDATE privacy_requests SET status='completed',completed_at=?1,expires_at=?2 WHERE id=?3 AND account_id=?4",
  )
    .bind(
      new Date().toISOString(),
      new Date(Date.now() + 86400000).toISOString(),
      task.entity_id,
      task.account_id,
    )
    .run();
};
