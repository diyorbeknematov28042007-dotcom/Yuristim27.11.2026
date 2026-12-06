import { Hono } from "hono";
import { AppError } from "@yuristim/errors";
import { successResponse } from "@yuristim/contracts";
import { constantTimeTextEqual, sha256Hex, enforceRateLimit } from "@yuristim/security";
import { repositoryFor } from "../services/auth";
import { sealChunk, openChunk } from "../services/private-storage";
import { runOperationalJobs } from "../services/operations";
import { createStagingBackup, readStagingBackup } from "../services/backups";
import type { AppBindings } from "../types";
import type { Context, MiddlewareHandler } from "hono";
export const opsStorageRoutes = new Hono<AppBindings>();
const authorizeOperations: MiddlewareHandler<AppBindings> = async (
  c: Context<AppBindings>,
  next,
) => {
  if (c.env.APP_ENV !== "staging") throw new AppError("NOT_FOUND", "Resource not found");
  const expected = c.env.STAGING_OPERATIONS_TOKEN;
  if (
    !expected ||
    expected.length < 32 ||
    !(await constantTimeTextEqual(c.req.header("x-yuristim-ops-token") ?? "", expected))
  )
    throw new AppError("UNAUTHORIZED", "Operational authentication failed");
  enforceRateLimit(
    await repositoryFor(c).checkRateLimit({
      keyHash: await sha256Hex("staging_storage_operations"),
      scope: "storage_ops",
      nowSeconds: Math.floor(Date.now() / 1000),
      windowSeconds: 900,
      maximum: 5,
    }),
  );
  await next();
};
opsStorageRoutes.use("/storage/*", authorizeOperations);
opsStorageRoutes.use("/maintenance/*", authorizeOperations);
opsStorageRoutes.post("/storage/probe", async (c) => {
  if (!c.env.PRIVATE_FILES || !c.env.BACKUPS || !c.env.AUTH_ENCRYPTION_KEY)
    throw new AppError("SERVICE_UNAVAILABLE", "Private storage bindings are unavailable");
  const results = [];
  for (const [name, bucket] of [
    ["files", c.env.PRIVATE_FILES],
    ["backups", c.env.BACKUPS],
  ] as const) {
    const id = crypto.randomUUID();
    const key = `probes/${id}`;
    const plain = new TextEncoder().encode(`YURISTIM_PRIVATE_R2_PROBE:${id}`);
    try {
      await bucket.put(key, await sealChunk(plain, c.env.AUTH_ENCRYPTION_KEY, "operations", id, 0));
      const object = await bucket.get(key);
      if (!object) throw new Error("probe_object_missing");
      const bytes = await object.arrayBuffer();
      const opened = await openChunk(bytes, c.env.AUTH_ENCRYPTION_KEY, "operations", id, 0);
      if (
        (await sha256Hex(opened)) !== (await sha256Hex(plain)) ||
        (await sha256Hex(new Uint8Array(bytes))) === (await sha256Hex(plain))
      )
        throw new Error("probe_integrity_failed");
    } finally {
      await bucket.delete(key);
    }
    results.push({
      bucket: name,
      encryptedRoundtrip: true,
      probeDeleted: (await bucket.head(key)) === null,
    });
  }
  return c.json(successResponse({ results, accountDataTouched: false }, c.get("requestId")));
});
opsStorageRoutes.post("/maintenance/run", async (c) => {
  await runOperationalJobs(c.env);
  await createStagingBackup(c.env);
  const checks = await c.env.DB.prepare(
    "SELECT name,status FROM operational_checks ORDER BY name",
  ).all();
  return c.json(successResponse({ checks: checks.results }, c.get("requestId")));
});

// Fixed latest-staging artifact only; no caller-supplied object key or database ID.
// This credential is independent of user sessions and removed after a recovery drill.
opsStorageRoutes.get("/maintenance/backup/download", async (c) => {
  const last = await c.env.DB.prepare(
    "SELECT details_json FROM operational_checks WHERE name='daily_backup' AND status='passed'",
  ).first<{ details_json: string }>();
  if (!last) throw new AppError("NOT_FOUND", "No successful backup exists");
  const { prefix } = JSON.parse(last.details_json) as { prefix: string };
  return readStagingBackup(c.env, prefix);
});
