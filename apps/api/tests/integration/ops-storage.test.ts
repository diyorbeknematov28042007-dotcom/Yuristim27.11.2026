import { env, SELF } from "cloudflare:test";
import { describe, it, expect } from "vitest";
import { readStagingBackup } from "../../src/services/backups";
import { sealChunk } from "../../src/services/private-storage";
import { sha256Hex } from "@yuristim/security";
const key = "synthetic-staging-storage-operations-secret";
describe("staging private operations", () => {
  it("denies unauthenticated operations and cleans encrypted probes", async () => {
    const url = "https://example.test/api/v1/ops/storage/probe";
    expect((await SELF.fetch(url, { method: "POST" })).status).toBe(401);
    expect(
      (
        await SELF.fetch(url, {
          method: "POST",
          headers: { "x-yuristim-ops-token": "wrong-nonempty-key" },
        })
      ).status,
    ).toBe(401);
    const r = await SELF.fetch(url, { method: "POST", headers: { "x-yuristim-ops-token": key } });
    expect(r.status).toBe(200);
    expect(await r.json()).toMatchObject({
      data: {
        accountDataTouched: false,
        results: [
          { bucket: "files", encryptedRoundtrip: true, probeDeleted: true },
          { bucket: "backups", encryptedRoundtrip: true, probeDeleted: true },
        ],
      },
    });
    expect((await env.PRIVATE_FILES.list({ prefix: "probes/" })).objects).toHaveLength(0);
    expect((await env.BACKUPS.list({ prefix: "probes/" })).objects).toHaveLength(0);
  });
  it("reports missing daily-backup credentials honestly", async () => {
    const r = await SELF.fetch("https://example.test/api/v1/ops/maintenance/run", {
      method: "POST",
      headers: { "x-yuristim-ops-token": key },
    });
    expect(r.status).toBe(200);
    const payload = await r.json<{ data: { checks: Array<{ name: string; status: string }> } }>();
    expect(payload.data.checks).toEqual(
      expect.arrayContaining([
        { name: "daily_backup", status: "blocked" },
        { name: "foreign_keys", status: "passed" },
        { name: "ledger_reconciliation", status: "passed" },
      ]),
    );
  });
  it("protects recovery downloads and rejects missing artifacts without arbitrary paths", async () => {
    const url = "https://example.test/api/v1/ops/maintenance/backup/download";
    expect((await SELF.fetch(url)).status).toBe(401);
    expect((await SELF.fetch(url, { headers: { "x-yuristim-ops-token": key } })).status).toBe(404);
  });
  it("verifies backup decryption/hash and rejects tampered chunks", async () => {
    const id = crypto.randomUUID(),
      prefix = `daily/synthetic/${id}`,
      secret = "synthetic-backup-encryption-secret";
    const bytes = new TextEncoder().encode("CREATE TABLE synthetic_restore(id TEXT);");
    await env.BACKUPS.put(
      prefix + "/manifest.json",
      JSON.stringify({ id, chunks: 1, bytes: bytes.length, sha256: await sha256Hex(bytes) }),
    );
    await env.BACKUPS.put(prefix + "/0", await sealChunk(bytes, secret, "backup", id, 0));
    expect(
      await (await readStagingBackup({ ...env, AUTH_ENCRYPTION_KEY: secret }, prefix)).text(),
    ).toContain("synthetic_restore");
    await env.BACKUPS.put(prefix + "/0", new Uint8Array([1, 2, 3]));
    await expect(
      readStagingBackup({ ...env, AUTH_ENCRYPTION_KEY: secret }, prefix),
    ).rejects.toThrow();
  });
});
