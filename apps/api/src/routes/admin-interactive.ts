import { successResponse } from "@yuristim/contracts";
import { AppError } from "@yuristim/errors";
import { interactiveServiceCodes, type InteractiveServiceCode } from "@yuristim/interactive";
import { requireAnyRole, sha256Hex } from "@yuristim/security";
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
import { interactiveRepositoryFor } from "../services/interactive";
import type { AppBindings } from "../types";

const interactiveAdmin: MiddlewareHandler<AppBindings> = async (context, next) => {
  const principal = context.get("principal");
  if (principal === undefined) throw new AppError("UNAUTHORIZED", "Authentication required");
  requireAnyRole(principal, ["owner", "super_admin", "admin"]);
  await next();
};

const interactiveApprover: MiddlewareHandler<AppBindings> = async (context, next) => {
  const principal = context.get("principal");
  if (principal === undefined) throw new AppError("UNAUTHORIZED", "Authentication required");
  requireAnyRole(principal, ["owner", "super_admin"]);
  await next();
};

const legalBasisSchema = z.object({
  title: z.string().trim().min(3).max(500),
  provision: z.string().trim().min(1).max(200).nullable(),
  officialUrl: z
    .url()
    .max(2048)
    .refine((value) => {
      const host = new URL(value).hostname.toLowerCase();
      return host === "lex.uz" || host === "www.lex.uz" || host.endsWith(".gov.uz");
    }, "Only approved official legal domains are allowed")
    .nullable(),
  effectiveFrom: z.string().date(),
  verifiedAt: z.string().date(),
});

const draftRuleSchema = z.object({
  formula: z.record(z.string(), z.unknown()),
  legalBasis: z.array(legalBasisSchema).min(1).max(20),
  effectiveFrom: z.string().datetime({ offset: true }),
  effectiveTo: z.string().datetime({ offset: true }).nullable().default(null),
  reason: z.string().trim().min(8).max(1000),
});

const decisionSchema = z.object({
  version: z.number().int().positive(),
  reason: z.string().trim().min(8).max(1000),
});

const parameterDraftSchema = z.object({
  value: z.string().regex(/^\d+$/).max(128),
  officialUrl: z
    .url()
    .max(2048)
    .refine((value) => {
      const host = new URL(value).hostname.toLowerCase();
      return host === "lex.uz" || host === "www.lex.uz";
    }),
  effectiveFrom: z.string().datetime({ offset: true }),
  effectiveTo: z.string().datetime({ offset: true }).nullable().default(null),
  reason: z.string().trim().min(8).max(1000),
});

const emergencySchema = z.object({
  disabled: z.boolean(),
  reason: z.string().trim().min(8).max(1000),
});

export const adminInteractiveRoutes = new Hono<AppBindings>();
adminInteractiveRoutes.use("*", sessionAuthenticationMiddleware);
adminInteractiveRoutes.use("*", csrfMiddleware);
adminInteractiveRoutes.use("*", adminRoleMiddleware);
adminInteractiveRoutes.use("*", adminTotpMiddleware);
adminInteractiveRoutes.use("*", interactiveAdmin);

adminInteractiveRoutes.get("/rules", async (context) =>
  context.json(
    successResponse(
      { rules: await interactiveRepositoryFor(context).adminRules() },
      context.get("requestId"),
    ),
  ),
);

adminInteractiveRoutes.get("/parameters", async (context) =>
  context.json(
    successResponse(
      { parameters: await interactiveRepositoryFor(context).adminParameters() },
      context.get("requestId"),
    ),
  ),
);

adminInteractiveRoutes.post("/rules/:code/versions", async (context) => {
  const principal = context.get("principal");
  if (principal === undefined) throw new AppError("UNAUTHORIZED", "Authentication required");
  const input = validateInput(draftRuleSchema, await parseJsonBody(context.req.raw));
  const version = await interactiveRepositoryFor(context).createRuleDraft({
    id: crypto.randomUUID(),
    code: context.req.param("code"),
    formulaJson: JSON.stringify(input.formula),
    legalBasisJson: JSON.stringify(input.legalBasis),
    effectiveFrom: input.effectiveFrom,
    effectiveTo: input.effectiveTo,
    actorAccountId: principal.accountId,
    reasonHash: await sha256Hex(input.reason),
    now: new Date().toISOString(),
  });
  return context.json(successResponse({ version, status: "draft" }, context.get("requestId")), 201);
});

adminInteractiveRoutes.post("/rules/:code/approve", interactiveApprover, async (context) => {
  const principal = context.get("principal");
  if (principal === undefined) throw new AppError("UNAUTHORIZED", "Authentication required");
  const input = validateInput(decisionSchema, await parseJsonBody(context.req.raw));
  await interactiveRepositoryFor(context).approveRule({
    code: context.req.param("code"),
    version: input.version,
    actorAccountId: principal.accountId,
    reasonHash: await sha256Hex(input.reason),
    rollback: false,
    now: new Date().toISOString(),
  });
  return context.json(successResponse({ approved: true }, context.get("requestId")));
});

adminInteractiveRoutes.post("/rules/:code/rollback", interactiveApprover, async (context) => {
  const principal = context.get("principal");
  if (principal === undefined) throw new AppError("UNAUTHORIZED", "Authentication required");
  const input = validateInput(decisionSchema, await parseJsonBody(context.req.raw));
  await interactiveRepositoryFor(context).approveRule({
    code: context.req.param("code"),
    version: input.version,
    actorAccountId: principal.accountId,
    reasonHash: await sha256Hex(input.reason),
    rollback: true,
    now: new Date().toISOString(),
  });
  return context.json(successResponse({ rolledBack: true }, context.get("requestId")));
});

adminInteractiveRoutes.post("/parameters/:code/versions", async (context) => {
  const principal = context.get("principal");
  if (principal === undefined) throw new AppError("UNAUTHORIZED", "Authentication required");
  const input = validateInput(parameterDraftSchema, await parseJsonBody(context.req.raw));
  const version = await interactiveRepositoryFor(context).createParameterDraft({
    id: crypto.randomUUID(),
    code: context.req.param("code"),
    value: input.value,
    officialUrl: input.officialUrl,
    effectiveFrom: input.effectiveFrom,
    effectiveTo: input.effectiveTo,
    actorAccountId: principal.accountId,
    reasonHash: await sha256Hex(input.reason),
    now: new Date().toISOString(),
  });
  return context.json(successResponse({ version, status: "draft" }, context.get("requestId")), 201);
});

adminInteractiveRoutes.post("/parameters/:code/approve", interactiveApprover, async (context) => {
  const principal = context.get("principal");
  if (principal === undefined) throw new AppError("UNAUTHORIZED", "Authentication required");
  const input = validateInput(decisionSchema, await parseJsonBody(context.req.raw));
  await interactiveRepositoryFor(context).approveParameter({
    code: context.req.param("code"),
    version: input.version,
    actorAccountId: principal.accountId,
    reasonHash: await sha256Hex(input.reason),
    rollback: false,
    now: new Date().toISOString(),
  });
  return context.json(successResponse({ approved: true }, context.get("requestId")));
});

adminInteractiveRoutes.post("/parameters/:code/rollback", interactiveApprover, async (context) => {
  const principal = context.get("principal");
  if (principal === undefined) throw new AppError("UNAUTHORIZED", "Authentication required");
  const input = validateInput(decisionSchema, await parseJsonBody(context.req.raw));
  await interactiveRepositoryFor(context).approveParameter({
    code: context.req.param("code"),
    version: input.version,
    actorAccountId: principal.accountId,
    reasonHash: await sha256Hex(input.reason),
    rollback: true,
    now: new Date().toISOString(),
  });
  return context.json(successResponse({ rolledBack: true }, context.get("requestId")));
});

adminInteractiveRoutes.post(
  "/services/:service/emergency",
  interactiveApprover,
  async (context) => {
    const principal = context.get("principal");
    if (principal === undefined) throw new AppError("UNAUTHORIZED", "Authentication required");
    const service = context.req.param("service");
    if (!interactiveServiceCodes.includes(service as InteractiveServiceCode)) {
      throw new AppError("NOT_FOUND", "Interactive service not found");
    }
    const input = validateInput(emergencySchema, await parseJsonBody(context.req.raw));
    const changed = await interactiveRepositoryFor(context).setServiceEmergencyState({
      serviceCode: service as InteractiveServiceCode,
      disabled: input.disabled,
      actorAccountId: principal.accountId,
      reasonHash: await sha256Hex(input.reason),
      now: new Date().toISOString(),
    });
    return context.json(
      successResponse(
        { disabled: input.disabled, affectedRules: changed },
        context.get("requestId"),
      ),
    );
  },
);
