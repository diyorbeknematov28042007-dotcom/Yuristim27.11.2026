import { env, SELF } from "cloudflare:test";
import { describe, it, expect } from "vitest";
import { createBotSession, bearerHeaders } from "../helpers/auth";
import {
  PrivateStorage,
  sealChunk,
  openChunk,
  storageKey,
  chunkBytes,
} from "../../src/services/private-storage";
import { DurableTasks, executeAccountExport, makeZip } from "../../src/services/durable-tasks";
const secret = "synthetic-private-storage-test-key-only";
describe("Private R2 storage and durable exports", () => {
  it("encrypts chunks, binds ciphertext to owner and denies cross-account reads/deletes", async () => {
    const owner = await createBotSession(SELF, "940000001");
    const other = await createBotSession(SELF, "940000002");
    const s = new PrivateStorage(env.DB, env.PRIVATE_FILES, secret);
    const file = await s.create(owner.accountId, {
      purpose: "document",
      name: "x.txt",
      mediaType: "text/plain",
      bytes: 5,
    });
    await s.put(owner.accountId, file.id, 0, new TextEncoder().encode("hello"));
    await s.put(owner.accountId, file.id, 0, new TextEncoder().encode("hello"));
    await expect(
      s.put(owner.accountId, file.id, 0, new TextEncoder().encode("other")),
    ).rejects.toThrow(/conflicts/);
    const raw = await env.PRIVATE_FILES.get(storageKey(owner.accountId, file.id, 0));
    expect(new TextDecoder().decode(await raw!.arrayBuffer())).not.toContain("hello");
    await expect(s.file(other.accountId, file.id)).rejects.toThrow(/not found/);
    await expect(s.remove(other.accountId, file.id)).rejects.toThrow(/not found/);
    await s.finish(owner.accountId, file.id);
    expect(await (await s.download(owner.accountId, file.id)).text()).toBe("hello");
    await s.remove(owner.accountId, file.id);
    expect(await env.PRIVATE_FILES.get(storageKey(owner.accountId, file.id, 0))).toBeNull();
  });
  it("rejects incomplete uploads and quarantines unsupported binary content", async () => {
    const u = await createBotSession(SELF, "940000003");
    const s = new PrivateStorage(env.DB, env.PRIVATE_FILES, secret);
    const f = await s.create(u.accountId, {
      purpose: "document",
      name: "x.pdf",
      mediaType: "application/pdf",
      bytes: 5,
    });
    await expect(s.finish(u.accountId, f.id)).rejects.toThrow(/incomplete/);
    await s.put(u.accountId, f.id, 0, new TextEncoder().encode("%PDF-"));
    expect((await s.finish(u.accountId, f.id)).status).toBe("quarantined");
    await expect(s.download(u.accountId, f.id)).rejects.toThrow(/quarantined/);
  });
  it("validates UTF-8 across chunk boundaries and expires stored data", async () => {
    const u = await createBotSession(SELF, "940000004");
    const s = new PrivateStorage(env.DB, env.PRIVATE_FILES, secret);
    const b = new TextEncoder().encode("x".repeat(chunkBytes - 1) + "€");
    const f = await s.create(u.accountId, {
      purpose: "document",
      name: "unicode.txt",
      mediaType: "text/plain",
      bytes: b.length,
    });
    await s.put(u.accountId, f.id, 0, b.slice(0, chunkBytes));
    await s.put(u.accountId, f.id, 1, b.slice(chunkBytes));
    expect((await s.finish(u.accountId, f.id)).status).toBe("ready");
    await env.DB.prepare("UPDATE private_files SET expires_at=?1 WHERE id=?2")
      .bind("2000-01-01T00:00:00Z", f.id)
      .run();
    await s.sweep();
    await expect(s.file(u.accountId, f.id)).rejects.toThrow(/not found/);
  });
  it("rejects swapped owner ciphertext and independently claims one lease", async () => {
    const data = await sealChunk(new TextEncoder().encode("secret"), secret, "a", "file", 0);
    await expect(openChunk(data.buffer as ArrayBuffer, secret, "b", "file", 0)).rejects.toThrow();
    const u = await createBotSession(SELF, "940000005");
    const tasks = new DurableTasks(env.DB);
    await tasks.enqueue("account_export", crypto.randomUUID(), u.accountId);
    const leases = await Promise.all([tasks.claim(), tasks.claim()]);
    expect(leases.filter(Boolean)).toHaveLength(1);
    const task = leases.find(Boolean)!;
    await tasks.checkpoint(task, "provider_started");
    await env.DB.prepare("UPDATE durable_tasks SET lease_until='2000-01-01' WHERE id=?1")
      .bind(task.id)
      .run();
    expect(await tasks.claim()).toBeNull();
    expect(
      (
        await env.DB.prepare("SELECT status FROM durable_tasks WHERE id=?1")
          .bind(task.id)
          .first<{ status: string }>()
      )?.status,
    ).toBe("reconciliation_required");
  });
  it("produces a private ZIP with only account-owned records and no auth credentials", async () => {
    const u = await createBotSession(SELF, "940000006");
    const tasks = new DurableTasks(env.DB);
    const request = crypto.randomUUID();
    await env.DB.prepare(
      "INSERT INTO privacy_requests(id,account_id,request_type,status) VALUES(?1,?2,'export','pending')",
    )
      .bind(request, u.accountId)
      .run();
    await tasks.enqueue("account_export", request, u.accountId);
    const task = await tasks.claim();
    expect(task).not.toBeNull();
    await executeAccountExport(task!, tasks, { ...env, AUTH_ENCRYPTION_KEY: secret });
    const stored = await env.DB.prepare("SELECT result_json FROM durable_tasks WHERE id=?1")
      .bind(task!.id)
      .first<{ result_json: string }>();
    const { fileId } = JSON.parse(stored!.result_json) as { fileId: string };
    const body = await (
      await new PrivateStorage(env.DB, env.PRIVATE_FILES, secret).download(u.accountId, fileId)
    ).arrayBuffer();
    const zip = new Uint8Array(body);
    expect(new DataView(body).getUint32(0, true)).toBe(0x04034b50);
    const content = new TextDecoder().decode(zip);
    expect(content).toContain(u.accountId);
    expect(content).not.toContain("token_hash");
    expect(content).not.toContain(u.accessToken);
    expect(makeZip("x", new Uint8Array([1]))[0]).toBe(0x50);
  });
  it("reuses concurrent upload intents and enforces the pending-upload quota", async () => {
    const u = await createBotSession(SELF, "940000008");
    const storage = new PrivateStorage(env.DB, env.PRIVATE_FILES, secret);
    const input = { purpose: "document", name: "one.txt", mediaType: "text/plain", bytes: 1 };
    const pair = await Promise.all([
      storage.create(u.accountId, input, 24, "same-upload-key"),
      storage.create(u.accountId, input, 24, "same-upload-key"),
    ]);
    expect(pair[0].id).toBe(pair[1].id);
    await expect(
      storage.create(u.accountId, { ...input, bytes: 2 }, 24, "same-upload-key"),
    ).rejects.toThrow(/conflict/);
    const more = await Promise.allSettled(
      Array.from({ length: 4 }, () => storage.create(u.accountId, input)),
    );
    expect(more.filter((r) => r.status === "fulfilled")).toHaveLength(2);
    expect(
      (
        await env.DB.prepare(
          "SELECT count(*) AS n FROM private_files WHERE account_id=?1 AND status='uploading'",
        )
          .bind(u.accountId)
          .first<{ n: number }>()
      )?.n,
    ).toBe(3);
  });
  it("executes authenticated HTTP upload/download with tenant isolation and CSRF denial", async () => {
    const u = await createBotSession(SELF, "940000009");
    const other = await createBotSession(SELF, "940000010");
    await env.DB.prepare("UPDATE feature_flags SET enabled=1 WHERE key='private_storage'").run();
    try {
      const created = await SELF.fetch("https://example.test/api/v1/files", {
        method: "POST",
        headers: { ...bearerHeaders(u.accessToken), "idempotency-key": "http-private-001" },
        body: JSON.stringify({
          purpose: "document",
          name: "sample.txt",
          mediaType: "text/plain",
          bytes: 5,
        }),
      });
      expect(created.status).toBe(201);
      const payload = await created.json<{ data: { file: { id: string } } }>();
      const url = `https://example.test/api/v1/files/${payload.data.file.id}`;
      expect(
        (
          await SELF.fetch(url + "/chunks/0", {
            method: "POST",
            headers: bearerHeaders(u.accessToken),
            body: "hello",
          })
        ).status,
      ).toBe(200);
      expect(
        (
          await SELF.fetch(url + "/complete", {
            method: "POST",
            headers: bearerHeaders(u.accessToken),
          })
        ).status,
      ).toBe(200);
      const download = await SELF.fetch(url + "/download", {
        headers: bearerHeaders(u.accessToken),
      });
      expect(download.headers.get("content-disposition")).toContain("attachment");
      expect(await download.text()).toBe("hello");
      expect(
        (await SELF.fetch(url + "/download", { headers: bearerHeaders(other.accessToken) })).status,
      ).toBe(404);
      expect(
        (
          await SELF.fetch(url, {
            method: "DELETE",
            headers: { ...bearerHeaders(u.accessToken), origin: "https://evil.test" },
          })
        ).status,
      ).toBe(403);
    } finally {
      await env.DB.prepare("UPDATE feature_flags SET enabled=0 WHERE key='private_storage'").run();
    }
  });
  it("keeps HTTP file routes authenticated and feature controlled", async () => {
    expect((await SELF.fetch("https://example.test/api/v1/files")).status).toBe(401);
    const u = await createBotSession(SELF, "940000007");
    expect(
      (
        await SELF.fetch("https://example.test/api/v1/files", {
          method: "POST",
          headers: bearerHeaders(u.accessToken),
          body: "{}",
        })
      ).status,
    ).toBe(403);
  });
});
