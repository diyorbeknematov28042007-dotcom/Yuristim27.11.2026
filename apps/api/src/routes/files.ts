import { Hono } from "hono";
import { z } from "zod";
import { AppError } from "@yuristim/errors";
import { successResponse } from "@yuristim/contracts";
import { parseJsonBody, validateInput } from "@yuristim/validation";
import { sha256Hex } from "@yuristim/security";
import {
  activeAccountMiddleware,
  sessionAuthenticationMiddleware,
  csrfMiddleware,
} from "../middleware/authentication";
import { repositoryFor } from "../services/auth";
import { PrivateStorage, chunkBytes } from "../services/private-storage";
import type { AppBindings } from "../types";
import type { Context } from "hono";
export const storageFor = (c: Context<AppBindings>): PrivateStorage => {
  if (!c.env.PRIVATE_FILES || !c.env.AUTH_ENCRYPTION_KEY)
    throw new AppError("FEATURE_DISABLED", "Private storage is not configured");
  return new PrivateStorage(c.env.DB, c.env.PRIVATE_FILES, c.env.AUTH_ENCRYPTION_KEY);
};
export const fileRoutes = new Hono<AppBindings>();
fileRoutes.use("*", sessionAuthenticationMiddleware, csrfMiddleware, activeAccountMiddleware);
fileRoutes.use("*", async (c: Context<AppBindings>, next) => {
  const enabled = await c.env.DB.prepare(
    "SELECT enabled FROM feature_flags WHERE key='private_storage'",
  ).first<{ enabled: number }>();
  if (enabled?.enabled !== 1) throw new AppError("FEATURE_DISABLED", "Private storage is disabled");
  const limit = await repositoryFor(c).checkRateLimit({
    keyHash: await sha256Hex(c.get("principal")!.accountId),
    scope: "private_files",
    nowSeconds: Math.floor(Date.now() / 1000),
    windowSeconds: 60,
    maximum: 120,
  });
  if (!limit.allowed) throw new AppError("RATE_LIMITED", "Private storage rate limit exceeded");
  await next();
});
fileRoutes.post("/", async (c) => {
  const input = validateInput(
    z.object({
      purpose: z.enum(["document", "verification", "research"]),
      name: z
        .string()
        .trim()
        .min(1)
        .max(180)
        .refine(
          (value) =>
            ![...value].some(
              (ch) =>
                ch.charCodeAt(0) < 32 || ch.charCodeAt(0) === 127 || ch === "/" || ch === "\\",
            ),
        ),
      mediaType: z.enum([
        "text/plain",
        "application/json",
        "application/pdf",
        "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
        "image/png",
        "image/jpeg",
      ]),
      bytes: z.number().int().positive().max(52428800),
    }),
    await parseJsonBody(c.req.raw),
  );
  const key = validateInput(z.string().min(8).max(128), c.req.header("idempotency-key"));
  const file = await storageFor(c).create(c.get("principal")!.accountId, input, 720, key);
  return c.json(
    successResponse({ file, chunkBytes, downloadRequiresAuthentication: true }, c.get("requestId")),
    201,
  );
});
fileRoutes.post("/:id/chunks/:sequence", async (c) => {
  const id = validateInput(z.uuid(), c.req.param("id"));
  const sequence = validateInput(z.coerce.number().int().min(0).max(99), c.req.param("sequence"));
  const bytes = new Uint8Array(await c.req.raw.arrayBuffer());
  await storageFor(c).put(c.get("principal")!.accountId, id, sequence, bytes);
  return c.json(successResponse({ stored: true }, c.get("requestId")));
});
fileRoutes.post("/:id/complete", async (c) =>
  c.json(
    successResponse(
      await storageFor(c).finish(
        c.get("principal")!.accountId,
        validateInput(z.uuid(), c.req.param("id")),
      ),
      c.get("requestId"),
    ),
  ),
);
fileRoutes.get("/:id", async (c) =>
  c.json(
    successResponse(
      await storageFor(c).file(
        c.get("principal")!.accountId,
        validateInput(z.uuid(), c.req.param("id")),
      ),
      c.get("requestId"),
    ),
  ),
);
fileRoutes.get("/:id/download", async (c) =>
  storageFor(c).download(c.get("principal")!.accountId, validateInput(z.uuid(), c.req.param("id"))),
);
fileRoutes.delete("/:id", async (c) => {
  await storageFor(c).remove(
    c.get("principal")!.accountId,
    validateInput(z.uuid(), c.req.param("id")),
  );
  return c.json(successResponse({ deleted: true }, c.get("requestId")));
});
