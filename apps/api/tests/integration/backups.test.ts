import { env } from "cloudflare:test";
import { beforeEach, describe, it, expect } from "vitest";
import { http, HttpResponse, type HttpResponseResolver } from "msw";
import { network } from "../helpers/network";
import { createStagingBackup, readStagingBackup } from "../../src/services/backups";
const root =
  "https://api.cloudflare.com/client/v4/accounts/aa8d13918e6ce0d9f30de11feaf2e127/d1/database/01d72d07-1fd7-41f7-9550-3cb58333b3e3";
const bindings = { ...env, D1_BACKUP_TOKEN: "synthetic-backup-token-for-tests-only" };
const definition = {
  type: "trigger",
  name: "synthetic_guard",
  sql: "CREATE TRIGGER synthetic_guard BEFORE DELETE ON synthetic_snapshot BEGIN SELECT RAISE(ABORT,'synthetic immutable'); END",
};
const inventory: HttpResponseResolver = async ({ request }) => {
  const { sql } = JSON.parse(await request.text()) as { sql: string };
  return HttpResponse.json({
    success: true,
    result: [
      {
        results: sql.includes("SELECT type,name,sql")
          ? [definition]
          : [{ name: "financial_ledger_entries" }, { name: "d1_migrations" }],
      },
    ],
  });
};
const check = async () => {
  const row = await env.DB.prepare(
    "SELECT status,details_json FROM operational_checks WHERE name='daily_backup'",
  ).first<{ status: string; details_json: string }>();
  return { status: row!.status, details: JSON.parse(row!.details_json) as Record<string, unknown> };
};
beforeEach(async () => {
  await env.DB.prepare("DELETE FROM operational_checks WHERE name='daily_backup'").run();
});
describe("bounded encrypted D1 backups", () => {
  it("records the failing API stage/status without exposing credentials or response bodies", async () => {
    network.use(
      http.post(root + "/query", () =>
        HttpResponse.json({ errors: [{ message: bindings.D1_BACKUP_TOKEN }] }, { status: 403 }),
      ),
    );
    await createStagingBackup(bindings);
    expect(await check()).toMatchObject({
      status: "failed",
      details: { stage: "inventory", reason: "backup_cloudflare_http_403" },
    });
    expect(JSON.stringify(await check())).not.toContain(bindings.D1_BACKUP_TOKEN);
  });
  it("does not treat a fresh older-format artifact as a complete current backup", async () => {
    await env.DB.prepare(
      "INSERT INTO operational_checks(name,status,checked_at,details_json) VALUES('daily_backup','passed',?1,?2)",
    )
      .bind(new Date().toISOString(), JSON.stringify({ format: "d1-filtered-sql-v1" }))
      .run();
    network.use(http.post(root + "/query", () => new HttpResponse(null, { status: 403 })));
    await createStagingBackup(bindings);
    expect(await check()).toMatchObject({ status: "failed", details: { stage: "inventory" } });
  });
  it("fails closed on an export error and a foreign download origin", async () => {
    network.use(
      http.post(root + "/query", inventory),
      http.post(root + "/export", () =>
        HttpResponse.json({
          success: false,
          result: { status: "error", error: bindings.D1_BACKUP_TOKEN },
        }),
      ),
    );
    await createStagingBackup(bindings);
    expect(await check()).toMatchObject({
      status: "failed",
      details: { reason: "backup_export_failed" },
    });
    network.use(
      http.post(root + "/export", () =>
        HttpResponse.json({
          success: true,
          result: { status: "complete", result: { signed_url: "http://127.0.0.1/private" } },
        }),
      ),
    );
    await createStagingBackup(bindings);
    expect(await check()).toMatchObject({
      status: "failed",
      details: { stage: "download_origin", reason: "unexpected_backup_download_origin" },
    });
  });
  it("does not follow a signed-download redirect to another origin", async () => {
    let followed = false;
    network.use(
      http.post(root + "/query", inventory),
      http.post(root + "/export", () =>
        HttpResponse.json({
          success: true,
          result: {
            status: "complete",
            result: { signed_url: "https://test.r2.cloudflarestorage.com/redirect.sql" },
          },
        }),
      ),
      http.get(
        "https://test.r2.cloudflarestorage.com/redirect.sql",
        () =>
          new HttpResponse(null, {
            status: 302,
            headers: { location: "https://untrusted.test/private" },
          }),
      ),
      http.get("https://untrusted.test/private", () => {
        followed = true;
        return HttpResponse.text("unexpected");
      }),
    );
    await createStagingBackup(bindings);
    expect(await check()).toMatchObject({
      status: "failed",
      details: { stage: "download", reason: "backup_export_download_failed" },
    });
    expect(followed).toBe(false);
  });
  it("rejects a migration racing the export instead of publishing mixed recovery schema", async () => {
    let reads = 0;
    network.use(
      http.post(root + "/query", async ({ request }) => {
        const { sql } = JSON.parse(await request.text()) as { sql: string };
        const rows = sql.includes("SELECT type,name,sql")
          ? [{ ...definition, sql: definition.sql + (++reads > 1 ? " " : "") }]
          : [{ name: "financial_ledger_entries" }, { name: "d1_migrations" }];
        return HttpResponse.json({ success: true, result: [{ results: rows }] });
      }),
      http.post(root + "/export", () =>
        HttpResponse.json({
          success: true,
          result: {
            status: "complete",
            result: { signed_url: "https://test.r2.cloudflarestorage.com/race.sql" },
          },
        }),
      ),
      http.get("https://test.r2.cloudflarestorage.com/race.sql", () =>
        HttpResponse.text("CREATE TABLE synthetic_snapshot(id TEXT);"),
      ),
    );
    await createStagingBackup(bindings);
    expect(await check()).toMatchObject({
      status: "failed",
      details: { stage: "schema_verify", reason: "backup_schema_changed" },
    });
  });
  it("stores a complete encrypted artifact and verifies its recovery hash", async () => {
    const sql =
      "CREATE TABLE synthetic_snapshot(id TEXT);\nINSERT INTO synthetic_snapshot VALUES('synthetic');";
    network.use(
      http.post(root + "/query", inventory),
      http.post(root + "/export", () =>
        HttpResponse.json({
          success: true,
          result: {
            status: "complete",
            result: { signed_url: "https://test.r2.cloudflarestorage.com/staging.sql" },
          },
        }),
      ),
      http.get("https://test.r2.cloudflarestorage.com/staging.sql", () => HttpResponse.text(sql)),
    );
    await createStagingBackup(bindings);
    const r = await check();
    expect(r.status, JSON.stringify(r.details)).toBe("passed");
    const prefix = String(r.details.prefix);
    const restored = await readStagingBackup(bindings, prefix);
    expect(restored.headers.get("cache-control")).toBe("no-store");
    const recoveredSql = new TextDecoder().decode(await restored.arrayBuffer());
    expect(recoveredSql).toContain(sql);
    expect(recoveredSql).toContain("CREATE TRIGGER IF NOT EXISTS synthetic_guard");
    await env.DB.exec(recoveredSql);
    await expect(env.DB.prepare("DELETE FROM synthetic_snapshot").run()).rejects.toThrow(
      /synthetic immutable/,
    );
    const raw = await env.BACKUPS.get(prefix + "/0");
    expect(new TextDecoder().decode(await raw!.arrayBuffer())).not.toContain("synthetic_snapshot");
  });
});
