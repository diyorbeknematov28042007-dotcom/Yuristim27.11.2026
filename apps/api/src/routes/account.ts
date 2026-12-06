import { successResponse } from "@yuristim/contracts";
import { AppError } from "@yuristim/errors";
import { sha256Hex } from "@yuristim/security";
import { parseJsonBody, validateInput } from "@yuristim/validation";
import { Hono } from "hono";
import { z } from "zod";
import {
  activeAccountMiddleware,
  csrfMiddleware,
  sessionAuthenticationMiddleware,
} from "../middleware/authentication";
import { clearAuthenticationCookies, repositoryFor } from "../services/auth";
import type { AppBindings } from "../types";

const onboardingSchema = z.object({
  displayName: z.string().trim().min(1).max(64),
});

const profileSchema = z
  .object({
    displayName: z.string().trim().min(1).max(64).optional(),
    locale: z.enum(["uz", "ru", "en"]).optional(),
    notificationsEnabled: z.boolean().optional(),
    securityAlertsEnabled: z.boolean().optional(),
  })
  .refine((value) => Object.values(value).some((item) => item !== undefined), {
    message: "At least one field is required",
  });

const consentSchema = z.object({
  type: z.enum(["terms", "privacy", "marketing"]),
  version: z.string().trim().min(1).max(64),
  granted: z.boolean(),
});

const deletionSchema = z.object({ confirmation: z.literal("DELETE") });

export const accountRoutes = new Hono<AppBindings>();
accountRoutes.use("*", sessionAuthenticationMiddleware);
accountRoutes.use("*", csrfMiddleware);

accountRoutes.get("/", async (context) => {
  const principal = context.get("principal");
  if (principal === undefined) throw new AppError("UNAUTHORIZED", "Authentication required");
  const account = await repositoryFor(context).getAccount(principal.accountId);
  return context.json(
    successResponse(
      {
        id: account.id,
        displayName: account.displayName,
        telegramDisplayName: account.telegramDisplayName,
        telegramUsername: account.telegramUsername,
        status: account.status,
        onboardingCompleted: account.onboardingCompleted,
        settings: {
          locale: account.locale,
          notificationsEnabled: account.notificationsEnabled,
          securityAlertsEnabled: account.securityAlertsEnabled,
        },
        createdAt: account.createdAt,
      },
      context.get("requestId"),
    ),
  );
});

accountRoutes.patch("/onboarding", activeAccountMiddleware, async (context) => {
  const principal = context.get("principal");
  if (principal === undefined) throw new AppError("UNAUTHORIZED", "Authentication required");
  const input = validateInput(onboardingSchema, await parseJsonBody(context.req.raw));
  const account = await repositoryFor(context).completeOnboarding(
    principal.accountId,
    input.displayName,
    new Date().toISOString(),
  );
  await repositoryFor(context).recordSecurityEvent({
    accountId: principal.accountId,
    sessionId: principal.sessionId,
    eventType: "onboarding_completed",
    requestId: context.get("requestId"),
  });
  return context.json(
    successResponse(
      { displayName: account.displayName, onboardingCompleted: account.onboardingCompleted },
      context.get("requestId"),
    ),
  );
});

accountRoutes.patch("/profile", activeAccountMiddleware, async (context) => {
  const principal = context.get("principal");
  if (principal === undefined) throw new AppError("UNAUTHORIZED", "Authentication required");
  const input = validateInput(profileSchema, await parseJsonBody(context.req.raw));
  const account = await repositoryFor(context).updateProfile({
    accountId: principal.accountId,
    ...(input.displayName === undefined ? {} : { displayName: input.displayName }),
    ...(input.locale === undefined ? {} : { locale: input.locale }),
    ...(input.notificationsEnabled === undefined
      ? {}
      : { notificationsEnabled: input.notificationsEnabled }),
    ...(input.securityAlertsEnabled === undefined
      ? {}
      : { securityAlertsEnabled: input.securityAlertsEnabled }),
    now: new Date().toISOString(),
  });
  return context.json(
    successResponse(
      {
        displayName: account.displayName,
        locale: account.locale,
        notificationsEnabled: account.notificationsEnabled,
        securityAlertsEnabled: account.securityAlertsEnabled,
      },
      context.get("requestId"),
    ),
  );
});

accountRoutes.get("/consents", async (context) => {
  const principal = context.get("principal");
  if (principal === undefined) throw new AppError("UNAUTHORIZED", "Authentication required");
  return context.json(
    successResponse(
      { consents: await repositoryFor(context).listConsents(principal.accountId) },
      context.get("requestId"),
    ),
  );
});

accountRoutes.post("/consents", activeAccountMiddleware, async (context) => {
  const principal = context.get("principal");
  if (principal === undefined) throw new AppError("UNAUTHORIZED", "Authentication required");
  const input = validateInput(consentSchema, await parseJsonBody(context.req.raw));
  await repositoryFor(context).recordConsent({
    accountId: principal.accountId,
    ...input,
    now: new Date().toISOString(),
  });
  return context.json(successResponse({ recorded: true }, context.get("requestId")), 201);
});

accountRoutes.get("/sessions", async (context) => {
  const principal = context.get("principal");
  if (principal === undefined) throw new AppError("UNAUTHORIZED", "Authentication required");
  const sessions = await repositoryFor(context).listSessions(principal.accountId);
  return context.json(
    successResponse({ sessions, currentSessionId: principal.sessionId }, context.get("requestId")),
  );
});

accountRoutes.delete("/sessions/:sessionId", async (context) => {
  const principal = context.get("principal");
  if (principal === undefined) throw new AppError("UNAUTHORIZED", "Authentication required");
  const revoked = await repositoryFor(context).revokeSession(
    context.req.param("sessionId"),
    principal.accountId,
    "device_revoked",
    new Date().toISOString(),
  );
  if (!revoked) throw new AppError("NOT_FOUND", "Session not found");
  if (context.req.param("sessionId") === principal.sessionId) clearAuthenticationCookies(context);
  return context.json(successResponse({ revoked: true }, context.get("requestId")));
});

accountRoutes.get("/security-events", async (context) => {
  const principal = context.get("principal");
  if (principal === undefined) throw new AppError("UNAUTHORIZED", "Authentication required");
  return context.json(
    successResponse(
      { events: await repositoryFor(context).listSecurityEvents(principal.accountId) },
      context.get("requestId"),
    ),
  );
});

accountRoutes.post("/export", activeAccountMiddleware, async (context) => {
  const principal = context.get("principal");
  if (principal === undefined) throw new AppError("UNAUTHORIZED", "Authentication required");
  const rate = await repositoryFor(context).checkRateLimit({
    keyHash: await sha256Hex(principal.accountId),
    scope: "account_export",
    nowSeconds: Math.floor(Date.now() / 1000),
    windowSeconds: 86400,
    maximum: 5,
  });
  if (!rate.allowed) throw new AppError("RATE_LIMITED", "Export request limit reached");
  const pending = await context.env.DB.prepare(
    "SELECT entity_id FROM durable_tasks WHERE account_id=?1 AND kind='account_export' AND status IN ('queued','running') LIMIT 1",
  )
    .bind(principal.accountId)
    .first<{ entity_id: string }>();
  if (pending)
    return context.json(
      successResponse(
        {
          requestId: pending.entity_id,
          status: "pending",
          executionEnabled: true,
          pollUrl: `/api/v1/account/exports/${pending.entity_id}`,
        },
        context.get("requestId"),
      ),
      202,
    );
  const configured = Boolean(context.env.PRIVATE_FILES && context.env.AUTH_ENCRYPTION_KEY);
  const flag = await context.env.DB.prepare(
    "SELECT count(*) AS n FROM feature_flags WHERE key IN ('private_storage','account_export_execution') AND enabled=1",
  ).first<{ n: number }>();
  if (configured && flag?.n === 2) {
    const requestId = crypto.randomUUID();
    const taskId = crypto.randomUUID();
    const now = new Date().toISOString();
    await context.env.DB.batch([
      context.env.DB.prepare(
        "INSERT INTO privacy_requests(id,account_id,request_type,status) VALUES(?1,?2,'export','pending')",
      ).bind(requestId, principal.accountId),
      context.env.DB.prepare(
        "INSERT INTO durable_tasks(id,kind,entity_id,account_id,next_attempt_at,created_at,updated_at) VALUES(?1,'account_export',?2,?3,?4,?4,?4)",
      ).bind(taskId, requestId, principal.accountId, now),
    ]);
    return context.json(
      successResponse(
        {
          requestId,
          status: "pending",
          executionEnabled: true,
          pollUrl: `/api/v1/account/exports/${requestId}`,
        },
        context.get("requestId"),
      ),
      202,
    );
  }
  const requestId = await repositoryFor(context).createPrivacyRequest({
    accountId: principal.accountId,
    type: "export",
    status: "blocked_storage",
  });
  return context.json(
    successResponse(
      {
        requestId,
        status: "blocked_storage",
        executionEnabled: false,
        reason: "Private export storage is not enabled",
      },
      context.get("requestId"),
    ),
    202,
  );
});

accountRoutes.get("/exports/:id", activeAccountMiddleware, async (context) => {
  const owner = context.get("principal")!.accountId;
  const id = validateInput(z.uuid(), context.req.param("id"));
  const row = await context.env.DB.prepare(
    "SELECT p.id,p.status,p.expires_at,t.status AS task_status,t.result_json FROM privacy_requests p LEFT JOIN durable_tasks t ON t.entity_id=p.id AND t.account_id=p.account_id AND t.kind='account_export' WHERE p.id=?1 AND p.account_id=?2 AND p.request_type='export'",
  )
    .bind(id, owner)
    .first<{
      id: string;
      status: string;
      expires_at: string | null;
      task_status: string | null;
      result_json: string | null;
    }>();
  if (!row) throw new AppError("NOT_FOUND", "Export not found");
  const result =
    row.task_status === "completed" && row.result_json
      ? (JSON.parse(row.result_json) as { fileId: string })
      : null;
  return context.json(
    successResponse(
      {
        requestId: id,
        status: row.task_status ?? row.status,
        expiresAt: row.expires_at,
        downloadUrl:
          result && row.expires_at && Date.parse(row.expires_at) > Date.now()
            ? `/api/v1/files/${result.fileId}/download`
            : null,
      },
      context.get("requestId"),
    ),
  );
});

accountRoutes.post("/deletion", activeAccountMiddleware, async (context) => {
  const principal = context.get("principal");
  if (principal === undefined) throw new AppError("UNAUTHORIZED", "Authentication required");
  validateInput(deletionSchema, await parseJsonBody(context.req.raw));
  const requestId = await repositoryFor(context).createPrivacyRequest({
    accountId: principal.accountId,
    type: "deletion",
    status: "pending",
  });
  const now = new Date().toISOString();
  await repositoryFor(context).markDeletionPending(principal.accountId, now);
  await repositoryFor(context).recordSecurityEvent({
    accountId: principal.accountId,
    eventType: "account_deletion_requested",
    severity: "critical",
    requestId: context.get("requestId"),
  });
  clearAuthenticationCookies(context);
  return context.json(
    successResponse(
      {
        requestId,
        status: "pending",
        accountDisabled: true,
        irreversibleExecutionEnabled: false,
      },
      context.get("requestId"),
    ),
    202,
  );
});

accountRoutes.get("/financial-context", async (context) => {
  const principal = context.get("principal");
  if (principal === undefined) throw new AppError("UNAUTHORIZED", "Authentication required");
  return context.json(
    successResponse(
      await repositoryFor(context).getFinancialIntegrationContext(principal.accountId),
      context.get("requestId"),
    ),
  );
});
