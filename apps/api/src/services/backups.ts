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
export const createStagingBackup = async (env: AppBindings["Bindings"]): Promise<void> => {
  if (env.APP_ENV !== "staging") return;
  if (!env.BACKUPS || !env.D1_BACKUP_TOKEN || !env.AUTH_ENCRYPTION_KEY) {
    await recordOperationalCheck(env.DB, "daily_backup", "blocked", {
      reason: "backup_binding_or_export_token_missing",
    });
    return;
  }
  const previous = await env.DB.prepare(
    "SELECT checked_at,status FROM operational_checks WHERE name='daily_backup'",
  ).first<{ checked_at: string; status: string }>();
  if (previous?.status === "passed" && Date.parse(previous.checked_at) > Date.now() - 23 * 3600000)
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
    const bytes = new Uint8Array(size);
    let offset = 0;
    for (const p of parts) {
      bytes.set(p, offset);
      offset += p.length;
    }
    if (size === 0) throw new Error("backup_export_empty");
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
      format: "d1-filtered-sql-v1",
      rebuildFts: true,
    };
    stage = "manifest";
    await env.BACKUPS.put(`${prefix}/manifest.json`, JSON.stringify(manifest), {
      httpMetadata: { contentType: "application/json" },
    });
    await recordOperationalCheck(env.DB, "daily_backup", "passed", {
      prefix,
      bytes: size,
      sha256: manifest.sha256,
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
