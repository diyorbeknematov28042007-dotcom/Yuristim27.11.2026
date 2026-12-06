import { runOperationalJobs } from "../services/operations";
import { createStagingBackup, readStagingBackup } from "../services/backups";
import {
  adminRoles,
  developmentStages,
  hasAdminPermission,
  rolePermissions,
  stage15Backlog,
  type AdminPermission,
} from "@yuristim/admin";
import { successResponse } from "@yuristim/contracts";
import { D1AdminRepository } from "@yuristim/database";
import { AppError } from "@yuristim/errors";
import { sha256Hex } from "@yuristim/security";
import { parseJsonBody, validateInput } from "@yuristim/validation";
import { Hono, type Context } from "hono";
import { z } from "zod";
import {
  adminRoleMiddleware,
  adminTotpMiddleware,
  csrfMiddleware,
  sessionAuthenticationMiddleware,
} from "../middleware/authentication";
import type { AppBindings } from "../types";

const userStatusSchema = z.object({
  status: z.enum(["active", "restricted", "suspended", "banned"]),
  reason: z.string().trim().min(8).max(256),
});
const sensitiveAccessSchema = z.object({
  accountId: z.uuid(),
  scope: z.enum(["telegram_identity", "security_history"]),
  reason: z.string().trim().min(12).max(256),
  durationMinutes: z.number().int().min(5).max(60).default(15),
});
const rolesSchema = z.object({
  roles: z
    .array(z.enum(["super_admin", "admin", "moderator", "support"]))
    .max(4)
    .refine((roles) => new Set(roles).size === roles.length, "Roles must be unique"),
  reason: z.string().trim().min(8).max(256),
});
const supportSchema = z.object({
  status: z.enum(["open", "assigned", "in_progress", "pending", "resolved", "closed", "reopened"]),
  assignedAdminId: z.uuid().nullable().default(null),
  note: z.string().trim().max(1000).nullable().default(null),
});

export const adminPanelRoutes = new Hono<AppBindings>();
adminPanelRoutes.use("*", sessionAuthenticationMiddleware);
adminPanelRoutes.use("*", csrfMiddleware);
adminPanelRoutes.use("*", adminRoleMiddleware);
adminPanelRoutes.use("*", adminTotpMiddleware);

const repositoryFor = (context: Context<AppBindings>) => {
  const config = context.get("config");
  if (config === undefined) throw new AppError("SERVICE_UNAVAILABLE", "Configuration unavailable");
  return new D1AdminRepository(context.env.DB, {
    timeoutMs: config.REQUEST_TIMEOUT_MS,
    signal: context.req.raw.signal,
  });
};

const principalOf = (context: Context<AppBindings>) => {
  const principal = context.get("principal");
  if (principal === undefined) throw new AppError("UNAUTHORIZED", "Authentication required");
  return principal;
};

const requirePermission = (context: Context<AppBindings>, permission: AdminPermission) => {
  const principal = principalOf(context);
  if (!hasAdminPermission(principal.roles, permission)) {
    throw new AppError("FORBIDDEN", "Insufficient admin permission");
  }
  return principal;
};

const recordAction = async (
  context: Context<AppBindings>,
  input: {
    action: string;
    targetType: string;
    targetId?: string;
    reason?: string;
    metadata?: Record<string, unknown>;
  },
) => {
  const principal = principalOf(context);
  await repositoryFor(context).recordAction({
    actorAccountId: principal.accountId,
    action: input.action,
    targetType: input.targetType,
    ...(input.targetId === undefined ? {} : { targetId: input.targetId }),
    ...(input.reason === undefined ? {} : { reasonHash: await sha256Hex(input.reason) }),
    ...(input.metadata === undefined ? {} : { metadata: input.metadata }),
    requestId: context.get("requestId"),
  });
};

adminPanelRoutes.get("/dashboard", async (context) => {
  requirePermission(context, "dashboard:read");
  return context.json(
    successResponse(await repositoryFor(context).dashboard(new Date()), context.get("requestId")),
  );
});

adminPanelRoutes.get("/users", async (context) => {
  requirePermission(context, "users:read");
  const input = validateInput(
    z.object({
      q: z.string().trim().max(80).optional(),
      status: z
        .enum(["active", "restricted", "suspended", "banned", "deletion_pending"])
        .optional(),
      plan: z.enum(["free", "pro"]).optional(),
      limit: z.coerce.number().int().min(1).max(100).default(25),
      offset: z.coerce.number().int().min(0).max(100_000).default(0),
    }),
    context.req.query(),
  );
  return context.json(
    successResponse(
      await repositoryFor(context).listUsers({
        ...(input.q === undefined ? {} : { query: input.q }),
        ...(input.status === undefined ? {} : { status: input.status }),
        ...(input.plan === undefined ? {} : { plan: input.plan }),
        limit: input.limit,
        offset: input.offset,
      }),
      context.get("requestId"),
    ),
  );
});

adminPanelRoutes.get("/users/:accountId", async (context) => {
  const principal = requirePermission(context, "users:read");
  const accountId = validateInput(z.uuid(), context.req.param("accountId"));
  const grantId = context.req.query("sensitiveAccessGrant");
  const revealTelegramIdentity =
    grantId !== undefined &&
    (await repositoryFor(context).hasSensitiveAccess({
      grantId,
      actorAccountId: principal.accountId,
      targetAccountId: accountId,
      scope: "telegram_identity",
      now: new Date().toISOString(),
    }));
  return context.json(
    successResponse(
      await repositoryFor(context).userProfile(accountId, revealTelegramIdentity),
      context.get("requestId"),
    ),
  );
});

adminPanelRoutes.post("/users/sensitive-access", async (context) => {
  const principal = requirePermission(context, "users:sensitive_access");
  const input = validateInput(sensitiveAccessSchema, await parseJsonBody(context.req.raw));
  const id = crypto.randomUUID();
  const expiresAt = new Date(Date.now() + input.durationMinutes * 60_000).toISOString();
  await repositoryFor(context).grantSensitiveAccess({
    id,
    actorAccountId: principal.accountId,
    targetAccountId: input.accountId,
    scope: input.scope,
    reasonHash: await sha256Hex(input.reason),
    expiresAt,
    requestId: context.get("requestId"),
  });
  await recordAction(context, {
    action: "sensitive_access_granted",
    targetType: "account",
    targetId: input.accountId,
    reason: input.reason,
    metadata: { scope: input.scope, expiresAt },
  });
  return context.json(
    successResponse({ id, expiresAt, scope: input.scope }, context.get("requestId")),
    201,
  );
});

adminPanelRoutes.patch("/users/:accountId/status", async (context) => {
  const principal = requirePermission(context, "users:moderate");
  const accountId = validateInput(z.uuid(), context.req.param("accountId"));
  const input = validateInput(userStatusSchema, await parseJsonBody(context.req.raw));
  const profile = await repositoryFor(context).userProfile(accountId, false);
  if (profile.roles.includes("owner"))
    throw new AppError("FORBIDDEN", "Owner account cannot be moderated");
  if (
    profile.roles.some((role) => adminRoles.includes(role as (typeof adminRoles)[number])) &&
    !principal.roles.includes("owner")
  ) {
    throw new AppError("FORBIDDEN", "Only Owner may moderate another administrator");
  }
  await repositoryFor(context).updateUserStatus(accountId, input.status);
  await recordAction(context, {
    action: "user_status_changed",
    targetType: "account",
    targetId: accountId,
    reason: input.reason,
    metadata: { from: profile.status, to: input.status },
  });
  return context.json(
    successResponse({ accountId, status: input.status }, context.get("requestId")),
  );
});

adminPanelRoutes.delete("/users/:accountId/sessions/:sessionId", async (context) => {
  const principal = requirePermission(context, "users:moderate");
  const accountId = validateInput(z.uuid(), context.req.param("accountId"));
  const profile = await repositoryFor(context).userProfile(accountId, false);
  if (
    profile.roles.includes("owner") ||
    (profile.roles.some((role) => adminRoles.includes(role as (typeof adminRoles)[number])) &&
      !principal.roles.includes("owner"))
  ) {
    throw new AppError("FORBIDDEN", "Administrator session is protected from delegated moderation");
  }
  const sessionId = validateInput(z.uuid(), context.req.param("sessionId"));
  await repositoryFor(context).revokeSession(accountId, sessionId, "admin_revoked");
  await recordAction(context, {
    action: "user_session_revoked",
    targetType: "session",
    targetId: sessionId,
    metadata: { accountId },
  });
  return context.json(successResponse({ revoked: true }, context.get("requestId")));
});

adminPanelRoutes.get("/security/roles", (context) => {
  requirePermission(context, "security:read");
  return context.json(
    successResponse(
      { roles: adminRoles.map((role) => ({ role, permissions: rolePermissions[role] })) },
      context.get("requestId"),
    ),
  );
});

adminPanelRoutes.put("/security/admins/:accountId/roles", async (context) => {
  const principal = requirePermission(context, "security:manage_roles");
  const accountId = validateInput(z.uuid(), context.req.param("accountId"));
  const input = validateInput(rolesSchema, await parseJsonBody(context.req.raw));
  await repositoryFor(context).replaceAdminRoles({
    targetAccountId: accountId,
    roles: input.roles,
    actorAccountId: principal.accountId,
  });
  await recordAction(context, {
    action: "admin_roles_replaced",
    targetType: "account",
    targetId: accountId,
    reason: input.reason,
    metadata: { roles: input.roles },
  });
  return context.json(successResponse({ accountId, roles: input.roles }, context.get("requestId")));
});

adminPanelRoutes.get("/security/overview", async (context) => {
  requirePermission(context, "security:read");
  return context.json(
    successResponse(await repositoryFor(context).securityOverview(), context.get("requestId")),
  );
});

adminPanelRoutes.get("/infrastructure", (context) => {
  requirePermission(context, "infrastructure:read");
  const resources = [
    {
      id: "workers",
      label: "Cloudflare Workers",
      status: "available",
      detail: "Current API binding",
    },
    { id: "d1", label: "D1", status: "available", detail: "Authoritative database" },
    {
      id: "r2",
      label: "R2",
      status: context.env.RESEARCH_FILES === undefined ? "unavailable" : "available",
      detail:
        context.env.RESEARCH_FILES === undefined
          ? "No approved binding"
          : "Private binding present",
    },
    {
      id: "queues",
      label: "Queues",
      status: context.env.RESEARCH_JOBS === undefined ? "unavailable" : "available",
      detail:
        context.env.RESEARCH_JOBS === undefined
          ? "No approved binding"
          : "Research queue binding present",
    },
    { id: "vectorize", label: "Vectorize", status: "unavailable", detail: "No configured binding" },
    { id: "workflows", label: "Workflows", status: "unavailable", detail: "No configured binding" },
    {
      id: "cron",
      label: "Cron Triggers",
      status: "available",
      detail: "Worker scheduled handler configured",
    },
  ];
  return context.json(
    successResponse({ resources, productionManaged: false }, context.get("requestId")),
  );
});

adminPanelRoutes.get("/analytics", async (context) => {
  requirePermission(context, "dashboard:read");
  return context.json(
    successResponse(await repositoryFor(context).dashboard(new Date()), context.get("requestId")),
  );
});

adminPanelRoutes.get("/settings", async (context) => {
  requirePermission(context, "dashboard:read");
  const repository = repositoryFor(context);
  return context.json(
    successResponse(
      {
        maintenanceMode: await repository.setting("maintenance_mode"),
        featureFlags: await repository.featureFlags(),
        locales: ["uz", "ru", "en"],
        themes: ["light", "dark", "system"],
      },
      context.get("requestId"),
    ),
  );
});

adminPanelRoutes.patch("/settings/maintenance", async (context) => {
  requirePermission(context, "settings:manage");
  const input = validateInput(
    z.object({ enabled: z.boolean(), reason: z.string().trim().min(8).max(256) }),
    await parseJsonBody(context.req.raw),
  );
  await repositoryFor(context).updateSetting("maintenance_mode", input.enabled);
  await recordAction(context, {
    action: "maintenance_mode_changed",
    targetType: "system",
    reason: input.reason,
    metadata: { enabled: input.enabled },
  });
  return context.json(successResponse({ enabled: input.enabled }, context.get("requestId")));
});

adminPanelRoutes.patch("/settings/feature-flags/:key", async (context) => {
  requirePermission(context, "settings:manage");
  const key = validateInput(z.string().regex(/^[a-z][a-z0-9_]{2,63}$/u), context.req.param("key"));
  const input = validateInput(
    z.object({ enabled: z.boolean(), reason: z.string().trim().min(8).max(256) }),
    await parseJsonBody(context.req.raw),
  );
  if (
    input.enabled &&
    [
      "real_payments",
      "credit_purchases",
      "pro_subscription_purchases",
      "production_telegram_webhook",
      "telegram_production_webhook",
    ].includes(key)
  ) {
    throw new AppError(
      "FEATURE_DISABLED",
      "This capability requires a separately approved release",
    );
  }
  await repositoryFor(context).updateFeatureFlag(key, input.enabled);
  await recordAction(context, {
    action: "feature_flag_changed",
    targetType: "feature_flag",
    targetId: key,
    reason: input.reason,
    metadata: { enabled: input.enabled },
  });
  return context.json(successResponse({ key, enabled: input.enabled }, context.get("requestId")));
});

adminPanelRoutes.get("/support/tickets", async (context) => {
  requirePermission(context, "support:manage");
  return context.json(
    successResponse(
      { tickets: await repositoryFor(context).supportTickets() },
      context.get("requestId"),
    ),
  );
});

adminPanelRoutes.patch("/support/tickets/:ticketId", async (context) => {
  const principal = requirePermission(context, "support:manage");
  const ticketId = validateInput(z.uuid(), context.req.param("ticketId"));
  const input = validateInput(supportSchema, await parseJsonBody(context.req.raw));
  await repositoryFor(context).updateSupportTicket({
    ticketId,
    status: input.status,
    assignedAdminId: input.assignedAdminId,
    actorAccountId: principal.accountId,
    noteHash: input.note === null ? null : await sha256Hex(input.note),
  });
  await recordAction(context, {
    action: "support_ticket_updated",
    targetType: "support_ticket",
    targetId: ticketId,
    metadata: { status: input.status },
  });
  return context.json(
    successResponse({ ticketId, status: input.status }, context.get("requestId")),
  );
});

adminPanelRoutes.get("/notifications/status", async (context) => {
  requirePermission(context, "notifications:manage");
  return context.json(
    successResponse(await repositoryFor(context).notificationStatus(), context.get("requestId")),
  );
});

adminPanelRoutes.get("/development/tracker", (context) => {
  requirePermission(context, "development:read");
  return context.json(
    successResponse(
      {
        sourceOfTruth: "README.md",
        repository: "https://github.com/diyorbeknematov28042007-dotcom/Yuristim27.11.2026",
        stages: developmentStages.map((stage) => ({
          ...stage,
          pullRequestUrl:
            stage.pullRequest === null
              ? null
              : `https://github.com/diyorbeknematov28042007-dotcom/Yuristim27.11.2026/pull/${stage.pullRequest}`,
        })),
        stage15Backlog,
        productionReadiness: "not_ready",
      },
      context.get("requestId"),
    ),
  );
});

adminPanelRoutes.get("/operations", async (c) => {
  requirePermission(c, "infrastructure:read");
  const checks = await c.env.DB.prepare("SELECT * FROM operational_checks ORDER BY name").all();
  const incidents = await c.env.DB.prepare(
    "SELECT id,kind,status,opened_at,updated_at,delivery_status FROM operational_incidents ORDER BY updated_at DESC LIMIT 100",
  ).all();
  const tasks = await c.env.DB.prepare(
    "SELECT kind,status,count(*) AS count FROM durable_tasks GROUP BY kind,status",
  ).all();
  return c.json(
    successResponse(
      { checks: checks.results, incidents: incidents.results, tasks: tasks.results },
      c.get("requestId"),
    ),
  );
});
adminPanelRoutes.post("/operations/run", async (c) => {
  requirePermission(c, "settings:manage");
  await runOperationalJobs(c.env);
  await createStagingBackup(c.env);
  return c.json(successResponse({ checked: true }, c.get("requestId")));
});
adminPanelRoutes.get("/operations/backup/download", async (c) => {
  requirePermission(c, "settings:manage");
  const last = await c.env.DB.prepare(
    "SELECT details_json FROM operational_checks WHERE name='daily_backup' AND status='passed'",
  ).first<{ details_json: string }>();
  if (!last) throw new AppError("NOT_FOUND", "No successful backup exists");
  const details = JSON.parse(last.details_json) as { prefix: string };
  return readStagingBackup(c.env, details.prefix);
});
