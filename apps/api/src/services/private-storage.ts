import { AppError } from "@yuristim/errors";
import { sha256Hex } from "@yuristim/security";

export const chunkBytes = 524288;
export type StoredFile = {
  id: string;
  account_id: string;
  purpose: string;
  name: string;
  media_type: string;
  expected_bytes: number;
  status: "uploading" | "ready" | "quarantined" | "deleted";
  expires_at: string;
};
const keyFor = async (secret: string): Promise<CryptoKey> =>
  crypto.subtle.importKey(
    "raw",
    await crypto.subtle.digest(
      "SHA-256",
      new TextEncoder().encode(`yuristim.private-files.v1:${secret}`),
    ),
    "AES-GCM",
    false,
    ["encrypt", "decrypt"],
  );
export const storageKey = (accountId: string, fileId: string, sequence: number): string =>
  `private/${accountId}/${fileId}/${sequence}`;
const aad = (owner: string, id: string, sequence: number) =>
  new TextEncoder().encode(storageKey(owner, id, sequence));
export const sealChunk = async (
  body: Uint8Array,
  secret: string,
  owner: string,
  id: string,
  sequence: number,
): Promise<Uint8Array> => {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const encrypted = await crypto.subtle.encrypt(
    { name: "AES-GCM", iv, additionalData: aad(owner, id, sequence) },
    await keyFor(secret),
    body as BufferSource,
  );
  const out = new Uint8Array(iv.length + encrypted.byteLength);
  out.set(iv);
  out.set(new Uint8Array(encrypted), 12);
  return out;
};
export const openChunk = async (
  body: ArrayBuffer,
  secret: string,
  owner: string,
  id: string,
  sequence: number,
): Promise<Uint8Array> => {
  const bytes = new Uint8Array(body);
  return new Uint8Array(
    await crypto.subtle.decrypt(
      { name: "AES-GCM", iv: bytes.slice(0, 12), additionalData: aad(owner, id, sequence) },
      await keyFor(secret),
      bytes.slice(12),
    ),
  );
};
export class PrivateStorage {
  constructor(
    private db: D1Database,
    private bucket: R2Bucket,
    private secret: string,
  ) {}
  async file(owner: string, id: string): Promise<StoredFile> {
    const row = await this.db
      .prepare(
        "SELECT * FROM private_files WHERE id=?1 AND account_id=?2 AND status<>'deleted' AND expires_at>?3",
      )
      .bind(id, owner, new Date().toISOString())
      .first<StoredFile>();
    if (!row) throw new AppError("NOT_FOUND", "Private file not found");
    return row;
  }
  async create(
    owner: string,
    input: { purpose: string; name: string; mediaType: string; bytes: number },
    lifetimeHours = 720,
    idempotencyKey: string = crypto.randomUUID(),
  ): Promise<StoredFile> {
    if (!Number.isSafeInteger(input.bytes) || input.bytes < 1)
      throw new AppError("VALIDATION_ERROR", "Invalid file size");
    const requestHash = await sha256Hex(JSON.stringify(input));
    const existing = await this.db
      .prepare(
        "SELECT id,request_hash FROM private_files WHERE account_id=?1 AND idempotency_key=?2",
      )
      .bind(owner, idempotencyKey)
      .first<{ id: string; request_hash: string }>();
    if (existing) {
      if (existing.request_hash !== requestHash)
        throw new AppError("CONFLICT", "Upload idempotency conflict");
      return this.file(owner, existing.id);
    }
    const now = new Date();
    const id = crypto.randomUUID();
    const active = await this.db
      .prepare(
        "SELECT 1 AS active FROM subscription_contracts WHERE account_id=?1 AND status='active' AND starts_at<=?2 AND expires_at>?2 LIMIT 1",
      )
      .bind(owner, now.toISOString())
      .first();
    const maximum =
      input.purpose === "account_export"
        ? 25 * 1024 * 1024
        : active
          ? 50 * 1024 * 1024
          : 5 * 1024 * 1024;
    if (input.bytes > maximum) throw new AppError("PAYLOAD_TOO_LARGE", "Plan file limit exceeded");
    const count = await this.db
      .prepare(
        "SELECT count(*) AS n FROM private_files WHERE account_id=?1 AND status='uploading' AND expires_at>?2",
      )
      .bind(owner, now.toISOString())
      .first<{ n: number }>();
    if ((count?.n ?? 0) >= (active ? 10 : 3))
      throw new AppError("CONFLICT", "Pending upload limit reached");
    const expires = new Date(now.getTime() + lifetimeHours * 3600000).toISOString();
    try {
      await this.db
        .prepare(
          "INSERT INTO private_files(id,account_id,purpose,name,media_type,expected_bytes,status,expires_at,created_at,idempotency_key,request_hash) VALUES(?1,?2,?3,?4,?5,?6,'uploading',?7,?8,?9,?10)",
        )
        .bind(
          id,
          owner,
          input.purpose,
          input.name,
          input.mediaType,
          input.bytes,
          expires,
          now.toISOString(),
          idempotencyKey,
          requestHash,
        )
        .run();
    } catch (error) {
      const raced = await this.db
        .prepare(
          "SELECT id,request_hash FROM private_files WHERE account_id=?1 AND idempotency_key=?2",
        )
        .bind(owner, idempotencyKey)
        .first<{ id: string; request_hash: string }>();
      if (raced) {
        if (raced.request_hash !== requestHash)
          throw new AppError("CONFLICT", "Upload idempotency conflict");
        return this.file(owner, raced.id);
      }
      if (error instanceof Error && /pending upload quota exceeded/u.test(error.message))
        throw new AppError("CONFLICT", "Pending upload limit reached");
      throw error;
    }
    return this.file(owner, id);
  }
  async put(owner: string, id: string, sequence: number, bytes: Uint8Array): Promise<void> {
    if (!Number.isInteger(sequence) || sequence < 0 || sequence > 99)
      throw new AppError("VALIDATION_ERROR", "Invalid chunk sequence");
    const file = await this.file(owner, id);
    if (file.status !== "uploading") throw new AppError("CONFLICT", "Upload is closed");
    const expected = Math.min(chunkBytes, file.expected_bytes - sequence * chunkBytes);
    if (expected <= 0 || bytes.length !== expected)
      throw new AppError("VALIDATION_ERROR", "Unexpected chunk size or sequence");
    const hash = await sha256Hex(bytes);
    await this.db
      .prepare(
        "INSERT OR IGNORE INTO private_file_chunks(file_id,sequence,bytes,sha256) VALUES(?1,?2,?3,?4)",
      )
      .bind(id, sequence, bytes.length, hash)
      .run();
    const prior = await this.db
      .prepare("SELECT sha256,stored FROM private_file_chunks WHERE file_id=?1 AND sequence=?2")
      .bind(id, sequence)
      .first<{ sha256: string; stored: number }>();
    if (prior?.sha256 !== hash)
      throw new AppError("CONFLICT", "Chunk content conflicts with prior upload");
    if (prior.stored) return;
    await this.bucket.put(
      storageKey(owner, id, sequence),
      await sealChunk(bytes, this.secret, owner, id, sequence),
      { httpMetadata: { contentType: "application/octet-stream" } },
    );
    const updated = await this.db
      .prepare(
        "UPDATE private_file_chunks SET stored=1 WHERE file_id=?1 AND sequence=?2 AND EXISTS(SELECT 1 FROM private_files WHERE id=?1 AND status='uploading')",
      )
      .bind(id, sequence)
      .run();
    if (updated.meta.changes !== 1) {
      await this.bucket.delete(storageKey(owner, id, sequence));
      throw new AppError("CONFLICT", "Upload was closed");
    }
  }
  async finish(owner: string, id: string): Promise<StoredFile> {
    const file = await this.file(owner, id);
    if (file.status !== "uploading") return file;
    const chunks = await this.db
      .prepare(
        "SELECT sequence,bytes FROM private_file_chunks WHERE file_id=?1 AND stored=1 ORDER BY sequence",
      )
      .bind(id)
      .all<{ sequence: number; bytes: number }>();
    if (
      chunks.results.length !== Math.ceil(file.expected_bytes / chunkBytes) ||
      chunks.results.some((c, i) => c.sequence !== i) ||
      chunks.results.reduce((n, c) => n + c.bytes, 0) !== file.expected_bytes
    )
      throw new AppError("CONFLICT", "Upload is incomplete");
    // Safe text can be downloaded as an attachment. Binary formats remain quarantined until a real scanner is integrated.
    let status = "quarantined";
    if (file.media_type === "text/plain" || file.media_type === "application/json") {
      const decoder = new TextDecoder("utf-8", { fatal: true });
      for (const c of chunks.results) {
        const object = await this.bucket.get(storageKey(owner, id, c.sequence));
        if (!object) throw new AppError("SERVICE_UNAVAILABLE", "Private chunk unavailable");
        const bytes = await openChunk(
          await object.arrayBuffer(),
          this.secret,
          owner,
          id,
          c.sequence,
        );
        try {
          decoder.decode(bytes, { stream: true });
        } catch {
          throw new AppError("VALIDATION_ERROR", "Invalid UTF-8 content");
        }
        if (bytes.includes(0))
          throw new AppError("VALIDATION_ERROR", "Binary content is not allowed as text");
      }
      try {
        decoder.decode();
      } catch {
        throw new AppError("VALIDATION_ERROR", "Invalid UTF-8 content");
      }
      status = "ready";
    }
    await this.db
      .prepare(
        "UPDATE private_files SET status=?1 WHERE id=?2 AND account_id=?3 AND status='uploading'",
      )
      .bind(status, id, owner)
      .run();
    return this.file(owner, id);
  }
  async remove(owner: string, id: string): Promise<void> {
    const owned = await this.db
      .prepare("SELECT 1 FROM private_files WHERE id=?1 AND account_id=?2")
      .bind(id, owner)
      .first();
    if (!owned) throw new AppError("NOT_FOUND", "Private file not found");
    // Mark first: concurrent reads fail closed; cleanup is retried by the scheduled retention sweep.
    await this.db
      .prepare("UPDATE private_files SET status='deleted' WHERE id=?1 AND account_id=?2")
      .bind(id, owner)
      .run();
    const chunks = await this.db
      .prepare("SELECT sequence FROM private_file_chunks WHERE file_id=?1")
      .bind(id)
      .all<{ sequence: number }>();
    for (const c of chunks.results) await this.bucket.delete(storageKey(owner, id, c.sequence));
    await this.db.batch([
      this.db.prepare("DELETE FROM private_file_chunks WHERE file_id=?1").bind(id),
      this.db.prepare("DELETE FROM private_files WHERE id=?1 AND account_id=?2").bind(id, owner),
    ]);
  }
  async download(owner: string, id: string): Promise<Response> {
    const file = await this.file(owner, id);
    if (file.status !== "ready")
      throw new AppError("FEATURE_DISABLED", "File is quarantined pending content scanning");
    const { readable, writable } = new TransformStream<Uint8Array>();
    const writer = writable.getWriter();
    const transfer = (async () => {
      try {
        for (let i = 0; i < Math.ceil(file.expected_bytes / chunkBytes); i++) {
          const object = await this.bucket.get(storageKey(owner, id, i));
          if (!object) throw new Error("missing_chunk");
          await writer.write(
            await openChunk(await object.arrayBuffer(), this.secret, owner, id, i),
          );
        }
        await writer.close();
      } catch {
        await writer.abort(new Error("Private file transfer failed"));
      }
    })();
    void transfer.catch(() => undefined);
    return new Response(readable, {
      headers: {
        "content-type": "application/octet-stream",
        "content-disposition": `attachment; filename*=UTF-8''${encodeURIComponent(file.name)}`,
        "cache-control": "no-store",
        "x-content-type-options": "nosniff",
        "content-security-policy": "sandbox; default-src 'none'",
      },
    });
  }
  async sweep(now = new Date().toISOString()): Promise<number> {
    const files = await this.db
      .prepare(
        "SELECT id,account_id FROM private_files WHERE expires_at<=?1 OR status='deleted' LIMIT 10",
      )
      .bind(now)
      .all<{ id: string; account_id: string }>();
    for (const f of files.results) await this.remove(f.account_id, f.id);
    return files.results.length;
  }
}
