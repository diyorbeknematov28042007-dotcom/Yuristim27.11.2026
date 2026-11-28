import { successResponse } from "@yuristim/contracts";
import { AppError } from "@yuristim/errors";
import { requireAnyRole } from "@yuristim/security";
import { parseJsonBody, validateInput } from "@yuristim/validation";
import { Hono } from "hono";
import type { MiddlewareHandler } from "hono";
import { z } from "zod";
import {
  adminRoleMiddleware,
  adminTotpMiddleware,
  csrfMiddleware,
  sessionAuthenticationMiddleware,
} from "../middleware/authentication";
import { researchCapabilities } from "../services/research";
import type { AppBindings } from "../types";

const researchAdmin: MiddlewareHandler<AppBindings> = async (context, next) => {
  const principal = context.get("principal");
  if (principal === undefined) throw new AppError("UNAUTHORIZED", "Authentication required");
  requireAnyRole(principal, ["owner", "super_admin", "admin"]);
  await next();
};

const ownerOnly: MiddlewareHandler<AppBindings> = async (context, next) => {
  const principal = context.get("principal");
  if (principal === undefined) throw new AppError("UNAUTHORIZED", "Authentication required");
  requireAnyRole(principal, ["owner"]);
  await next();
};

export const adminResearchRoutes = new Hono<AppBindings>();
adminResearchRoutes.use("*", sessionAuthenticationMiddleware);
adminResearchRoutes.use("*", csrfMiddleware);
adminResearchRoutes.use("*", adminRoleMiddleware);
adminResearchRoutes.use("*", adminTotpMiddleware);
adminResearchRoutes.use("*", researchAdmin);

adminResearchRoutes.get("/status", async (context) =>
  context.json(successResponse(await researchCapabilities(context), context.get("requestId"))),
);

adminResearchRoutes.get("/sources", async (context) => {
  const result = await context.env.DB.prepare(
    "SELECT code, kind, base_url AS baseUrl, enabled, verification_level AS verificationLevel, terms_note AS termsNote, updated_at AS updatedAt FROM research_source_registry ORDER BY code",
  ).all();
  return context.json(successResponse({ sources: result.results }, context.get("requestId")));
});

adminResearchRoutes.patch("/sources/:code", ownerOnly, async (context) => {
  const input = validateInput(
    z.object({ enabled: z.boolean(), termsNote: z.string().trim().min(1).max(1000) }),
    await parseJsonBody(context.req.raw),
  );
  const result = await context.env.DB.prepare(
    "UPDATE research_source_registry SET enabled = ?1, terms_note = ?2, updated_at = ?3 WHERE code = ?4",
  )
    .bind(
      input.enabled ? 1 : 0,
      input.termsNote,
      new Date().toISOString(),
      context.req.param("code"),
    )
    .run();
  if (result.meta.changes !== 1) throw new AppError("NOT_FOUND", "Research source not found");
  return context.json(successResponse({ updated: true }, context.get("requestId")));
});

adminResearchRoutes.patch("/model", ownerOnly, async (context) => {
  const principal = context.get("principal");
  if (principal === undefined) throw new AppError("UNAUTHORIZED", "Authentication required");
  const input = validateInput(
    z.object({
      modelId: z.string().trim().min(3).max(128),
      reasoningEffort: z.enum(["high", "max"]),
      enabled: z.boolean(),
    }),
    await parseJsonBody(context.req.raw),
  );
  if (input.enabled) {
    if (context.env.OPENAI_API_KEY === undefined) {
      throw new AppError("SERVICE_UNAVAILABLE", "OpenAI provider is not configured");
    }
    const pricing = await context.env.DB.prepare(
      `SELECT 1 AS configured FROM pricing_versions v JOIN pricing_items i ON i.version_id = v.id
       WHERE v.status = 'active' AND i.price_key = 'research.openai.reasoning' LIMIT 1`,
    ).first<{ configured: number }>();
    if (pricing?.configured !== 1) {
      throw new AppError("SERVICE_UNAVAILABLE", "Verified research pricing is unavailable");
    }
  }
  await context.env.DB.prepare(
    `UPDATE research_model_registry SET model_id = ?1, reasoning_effort = ?2, status = ?3,
      updated_by_account_id = ?4, updated_at = ?5 WHERE id = 'research-openai-primary'`,
  )
    .bind(
      input.modelId,
      input.reasoningEffort,
      input.enabled ? "active" : "disabled",
      principal.accountId,
      new Date().toISOString(),
    )
    .run();
  return context.json(successResponse({ updated: true }, context.get("requestId")));
});

adminResearchRoutes.post("/emergency-stop", ownerOnly, async (context) => {
  const input = validateInput(
    z.object({ reason: z.string().trim().min(8).max(500) }),
    await parseJsonBody(context.req.raw),
  );
  const principal = context.get("principal");
  if (principal === undefined) throw new AppError("UNAUTHORIZED", "Authentication required");
  const now = new Date().toISOString();
  await context.env.DB.batch([
    context.env.DB.prepare(
      "UPDATE research_model_registry SET status = 'emergency_disabled', updated_by_account_id = ?1, updated_at = ?2 WHERE id = 'research-openai-primary'",
    ).bind(principal.accountId, now),
    context.env.DB.prepare(
      "UPDATE feature_flags SET enabled = 0, description = ?1, updated_at = ?2 WHERE key = 'research_execution'",
    ).bind(`Emergency stop: ${input.reason}`, now),
    context.env.DB.prepare(
      `INSERT INTO audit_events (id, actor_type, actor_id, action, entity_type, entity_id, request_id, metadata_json, created_at)
       VALUES (?1, 'admin', ?2, 'research.emergency_stop', 'research_engine', 'global', ?3, ?4, ?5)`,
    ).bind(
      crypto.randomUUID(),
      principal.accountId,
      context.get("requestId"),
      JSON.stringify({ reason: input.reason }),
      now,
    ),
  ]);
  return context.json(successResponse({ stopped: true }, context.get("requestId")));
});
