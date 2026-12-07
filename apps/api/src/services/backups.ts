import { sha256Hex } from "@yuristim/security";
import { sealChunk, openChunk, chunkBytes } from "./private-storage";
import { recordOperationalCheck } from "./operations";
import type { AppBindings } from "../types";
const account = "aa8d13918e6ce0d9f30de11feaf2e127";
const database = "01d72d07-1fd7-41f7-9550-3cb58333b3e3";
type ExportReply = {
  success: boolean;
  result: { status: string; at_bookmark?: string; result?: { signed_url: string } };
};
const api = async <T>(path: string, token: string, body: unknown): Promise<T> => {
  const r = await fetch(`https://api.cloudflare.com/client/v4/accounts/${account}${path}`, {
    method: "POST",
    headers: { authorization: `Bearer ${token}`, "content-type": "application/json" },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(20000),
  });
  if (!r.ok) {
    let suffix = "";
    try {
      const failure = await r.json<{ errors?: Array<{ code?: number }> }>();
      const code = failure.errors?.[0]?.code;
      if (code !== undefined && Number.isSafeInteger(code) && code >= 0 && code <= 1000000)
        suffix = `_code_${code}`;
    } catch {
      /* Never record a raw provider response or authentication header. */
    }
    throw new Error(`backup_cloudflare_http_${r.status}${suffix}`);
  }
  return r.json<T>();
};
type RecoveryDefinition = { type: "table" | "trigger" | "view"; name: string; sql: string };
const recoveryDefinitions = async (token: string): Promise<RecoveryDefinition[]> => {
  const reply = await api<{ result: Array<{ results: RecoveryDefinition[] }> }>(
    `/d1/database/${database}/query`,
    token,
    {
      sql: "SELECT type,name,sql FROM sqlite_schema WHERE sql IS NOT NULL AND (type IN ('trigger','view') OR (type='table' AND name='legal_provisions_fts')) ORDER BY type,name",
    },
  );
  return reply.result.flatMap((r) => r.results);
};
const recoveryTrailer = (rows: RecoveryDefinition[]): string => {
  const statement = (row: RecoveryDefinition): string => {
    const prefix =
      row.type === "table"
        ? "CREATE VIRTUAL TABLE"
        : row.type === "view"
          ? "CREATE VIEW"
          : "CREATE TRIGGER";
    const sql = row.sql.trim();
    if (!sql.toUpperCase().startsWith(prefix + " ")) throw new Error("backup_schema_unsupported");
    const remainder = sql.slice(prefix.length).trimStart();
    return `${prefix} ${remainder.toUpperCase().startsWith("IF NOT EXISTS ") ? "" : "IF NOT EXISTS "}${remainder.replace(/;+$/u, "")};`;
  };
  const table = rows.find((r) => r.type === "table" && r.name === "legal_provisions_fts");
  const fts = table
    ? `${statement(table)}
DELETE FROM legal_provisions_fts;
INSERT INTO legal_provisions_fts(provision_id,version_id,document_title,document_number,heading,body)
SELECT p.id,p.version_id,d.title,COALESCE(d.document_number,''),COALESCE(p.heading,''),p.body
FROM legal_provisions p JOIN legal_document_versions v ON v.id=p.version_id JOIN legal_documents d ON d.id=v.document_id;
`
    : "";
  return (
    "\n-- Recovery: restore omitted FTS, views and security/ledger triggers.\n" +
    fts +
    rows
      .filter((r) => r.type !== "table")
      .map(statement)
      .join("\n") +
    "\nPRAGMA foreign_keys=ON;\n"
  );
};
export const createStagingBackup = async (env: AppBindings["Bindings"]): Promise<void> => {
  if (env.APP_ENV !== "staging") return;
  if (!env.BACKUPS || !env.D1_BACKUP_TOKEN || !env.AUTH_ENCRYPTION_KEY) {
    await recordOperationalCheck(env.DB, "daily_backup", "blocked", {
      reason: "backup_binding_or_export_token_missing",
    });
    return;
  }
  const previous = await env.DB.prepare(
    "SELECT checked_at,status,details_json FROM operational_checks WHERE name='daily_backup'",
  ).first<{ checked_at: string; status: string; details_json: string }>();
  const priorDetails: unknown = JSON.parse(previous?.details_json ?? "{}");
  const currentFormat =
    typeof priorDetails === "object" &&
    priorDetails !== null &&
    "format" in priorDetails &&
    priorDetails.format === "d1-recovery-sql-v2";
  if (
    previous?.status === "passed" &&
    currentFormat &&
    Date.parse(previous.checked_at) > Date.now() - 23 * 3600000
  )
    return;
  let stage = "inventory";
  try {
    const q = await api<{ result: Array<{ results: Array<{ name: string }> }> }>(
      `/d1/database/${database}/query`,
      env.D1_BACKUP_TOKEN,
      {
        sql: "SELECT name FROM sqlite_schema WHERE type='table' AND name NOT LIKE 'sqlite_%' AND name NOT LIKE '_cf_%' AND name NOT LIKE 'legal_provisions_fts%' ORDER BY name",
      },
    );
    const tables = q.result.flatMap((x) => x.results).map((x) => x.name);
    if (!tables.includes("financial_ledger_entries") || !tables.includes("d1_migrations"))
      throw new Error("backup_table_inventory_incomplete");
    stage = "schema_snapshot";
    const schema = await recoveryDefinitions(env.D1_BACKUP_TOKEN);
    const schemaHash = await sha256Hex(JSON.stringify(schema));
    stage = "export_start";
    let response = await api<ExportReply>(`/d1/database/${database}/export`, env.D1_BACKUP_TOKEN, {
      output_format: "polling",
      dump_options: { tables },
    });
    for (let tries = 0; response.result.status !== "complete" && tries < 20; tries++) {
      if (response.result.status === "error") throw new Error("backup_export_failed");
      stage = "export_poll";
      await new Promise((resolve) => setTimeout(resolve, 1000));
      response = await api<ExportReply>(`/d1/database/${database}/export`, env.D1_BACKUP_TOKEN, {
        output_format: "polling",
        current_bookmark: response.result.at_bookmark,
      });
    }
    stage = "download_origin";
    const target = response.result.result?.signed_url;
    if (!target) throw new Error("backup_export_not_ready");
    const url = new URL(target);
    if (
      url.protocol !== "https:" ||
      !(url.hostname.endsWith(".cloudflarestorage.com") || url.hostname.endsWith(".cloudflare.com"))
    )
      throw new Error("unexpected_backup_download_origin");
    stage = "download";
    const exported = await fetch(url.toString(), {
      signal: AbortSignal.timeout(30000),
      redirect: "manual",
    });
    if (!exported.ok || !exported.body) throw new Error("backup_export_download_failed");
    const reader = exported.body.getReader();
    const parts: Uint8Array[] = [];
    let size = 0;
    while (true) {
      const p = await reader.read();
      if (p.done) break;
      size += p.value.length;
      if (size > 32 * 1024 * 1024) {
        await reader.cancel();
        throw new Error("backup_export_size_limit");
      }
      parts.push(p.value);
    }
    const exportedBytes = new Uint8Array(size);
    let offset = 0;
    for (const p of parts) {
      exportedBytes.set(p, offset);
      offset += p.length;
    }
    if (size === 0) throw new Error("backup_export_empty");
    stage = "schema_verify";
    if (
      (await sha256Hex(JSON.stringify(await recoveryDefinitions(env.D1_BACKUP_TOKEN)))) !==
      schemaHash
    )
      throw new Error("backup_schema_changed");
    const trailer = new TextEncoder().encode(recoveryTrailer(schema));
    const bytes = new Uint8Array(exportedBytes.length + trailer.length);
    bytes.set(exportedBytes);
    bytes.set(trailer, exportedBytes.length);
    size = bytes.length;
    if (size > 32 * 1024 * 1024) throw new Error("backup_export_size_limit");
    stage = "encrypt";
    const id = crypto.randomUUID();
    const stamp = new Date().toISOString();
    const prefix = `daily/${stamp.slice(0, 10)}/${id}`;
    for (let offset = 0; offset < bytes.length; offset += chunkBytes)
      await env.BACKUPS.put(
        `${prefix}/${offset / chunkBytes}`,
        await sealChunk(
          bytes.slice(offset, offset + chunkBytes),
          env.AUTH_ENCRYPTION_KEY,
          "backup",
          id,
          offset / chunkBytes,
        ),
      );
    const manifest = {
      id,
      createdAt: stamp,
      bytes: size,
      chunks: Math.ceil(size / chunkBytes),
      sha256: await sha256Hex(bytes),
      format: "d1-recovery-sql-v2",
      rebuildFts: false,
      recoverySchemaSha256: schemaHash,
      triggerCount: schema.filter((r) => r.type === "trigger").length,
    };
    stage = "manifest";
    await env.BACKUPS.put(`${prefix}/manifest.json`, JSON.stringify(manifest), {
      httpMetadata: { contentType: "application/json" },
    });
    await recordOperationalCheck(env.DB, "daily_backup", "passed", {
      prefix,
      bytes: size,
      sha256: manifest.sha256,
      triggerCount: manifest.triggerCount,
      format: manifest.format,
    });
  } catch (error) {
    const reason =
      error instanceof Error &&
      /^(?:backup_[a-z0-9_]+|unexpected_backup_download_origin)$/u.test(error.message)
        ? error.message
        : "backup_execution_failed";
    await recordOperationalCheck(env.DB, "daily_backup", "failed", { stage, reason });
  }
};
export const readStagingBackup = async (
  env: AppBindings["Bindings"],
  prefix: string,
): Promise<Response> => {
  if (!env.BACKUPS || !env.AUTH_ENCRYPTION_KEY) throw new Error("backup_unavailable");
  const object = await env.BACKUPS.get(`${prefix}/manifest.json`);
  if (!object) throw new Error("backup_not_found");
  const m = await object.json<{ id: string; chunks: number; bytes: number; sha256: string }>();
  if (m.chunks > 64 || m.bytes > 32 * 1024 * 1024) throw new Error("invalid_backup_manifest");
  const bytes = new Uint8Array(m.bytes);
  let offset = 0;
  for (let i = 0; i < m.chunks; i++) {
    const chunk = await env.BACKUPS.get(`${prefix}/${i}`);
    if (!chunk) throw new Error("missing_backup_chunk");
    const plain = await openChunk(
      await chunk.arrayBuffer(),
      env.AUTH_ENCRYPTION_KEY,
      "backup",
      m.id,
      i,
    );
    bytes.set(plain, offset);
    offset += plain.length;
  }
  if (offset !== m.bytes || (await sha256Hex(bytes)) !== m.sha256)
    throw new Error("backup_integrity_failed");
  return new Response(bytes, {
    headers: {
      "content-type": "application/octet-stream",
      "content-disposition": 'attachment; filename="yuristim-v3-staging.sql"',
      "cache-control": "no-store",
    },
  });
};
