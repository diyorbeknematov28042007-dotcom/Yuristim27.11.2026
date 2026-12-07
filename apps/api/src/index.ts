import { opsStorageRoutes } from "./routes/ops-storage";
import { successResponse, errorResponse } from "@yuristim/contracts";
import { AppError } from "@yuristim/errors";
import { logger } from "@yuristim/logger";
import { Hono } from "hono";
import type { ContentfulStatusCode } from "hono/utils/http-status";
import { ZodError } from "zod";
import { requestLoggingMiddleware } from "./middleware/logging";
import { requestContextMiddleware } from "./middleware/request-context";
import { runtimeConfigMiddleware } from "./middleware/runtime-config";
import {
  corsMiddleware,
  requestSizeMiddleware,
  secureHeadersMiddleware,
} from "./middleware/security";
import { readinessHandler, systemRoutes } from "./routes/system";
import { authRoutes, authenticatedAuthRoutes } from "./routes/auth";
import { createStagingBackup } from "./services/backups";
import { runOperationalJobs } from "./services/operations";
import { fileRoutes } from "./routes/files";
import { accountRoutes } from "./routes/account";
import { CbuFxProvider } from "./adapters/cbu";
import { adminRoutes } from "./routes/admin";
import { financialRoutes } from "./routes/financial";
import { adminFinancialRoutes } from "./routes/admin-financial";
import { aiRoutes } from "./routes/ai";
import { adminAIRoutes } from "./routes/admin-ai";
import { opsAIRoutes } from "./routes/ops-ai";
import { legalRoutes } from "./routes/legal";
import { adminLegalRoutes } from "./routes/admin-legal";
import { lawyerRoutes } from "./routes/lawyers";
import { adminLawyerRoutes } from "./routes/admin-lawyers";
import { researchRoutes } from "./routes/research";
import { adminResearchRoutes } from "./routes/admin-research";
import { interactiveRoutes } from "./routes/interactive";
import { adminInteractiveRoutes } from "./routes/admin-interactive";
import { botRoutes } from "./routes/bot";
import { adminPanelRoutes } from "./routes/admin-panel";
import {
  D1AIRepository,
  D1FinancialRepository,
  D1LegalKnowledgeRepository,
  D1ResearchRepository,
} from "@yuristim/database";
import type { AppBindings } from "./types";

export const app = new Hono<AppBindings>();

app.use("*", requestContextMiddleware);
app.use("*", secureHeadersMiddleware);
app.use("*", requestSizeMiddleware);
app.use("*", requestLoggingMiddleware);

app.get("/health", (context) =>
  context.json(successResponse({ status: "ok" }, context.get("requestId"))),
);

app.use("/ready", runtimeConfigMiddleware);
app.get("/ready", async (context) => {
  const config = context.get("config");
  if (config === undefined) throw new AppError("SERVICE_UNAVAILABLE", "Configuration unavailable");
  await readinessHandler(context.env.DB, config.REQUEST_TIMEOUT_MS, context.req.raw.signal);
  return context.json(
    successResponse(
      { status: "ready", dependencies: { database: "available" } },
      context.get("requestId"),
    ),
  );
});

app.use("/api/*", runtimeConfigMiddleware);
app.use("/api/*", corsMiddleware);
app.route("/api/v1", systemRoutes);
app.route("/api/v1/auth", authRoutes);
app.route("/api/v1/auth", authenticatedAuthRoutes);
app.route("/api/v1/account", accountRoutes);
app.route("/api/v1/files", fileRoutes);
app.route("/api/v1/ops", opsStorageRoutes);
app.route("/api/v1/admin/panel", adminPanelRoutes);
app.route("/api/v1/admin", adminRoutes);
app.route("/api/v1/financial", financialRoutes);
app.route("/api/v1/admin/financial", adminFinancialRoutes);
app.route("/api/v1/ai", aiRoutes);
app.route("/api/v1/admin/ai", adminAIRoutes);
app.route("/api/v1/ops/ai", opsAIRoutes);
app.route("/api/v1/legal", legalRoutes);
app.route("/api/v1/admin/legal", adminLegalRoutes);
app.route("/api/v1/lawyers", lawyerRoutes);
app.route("/api/v1/admin/lawyers", adminLawyerRoutes);
app.route("/api/v1/research", researchRoutes);
app.route("/api/v1/admin/research", adminResearchRoutes);
app.route("/api/v1/interactive", interactiveRoutes);
app.route("/api/v1/admin/interactive", adminInteractiveRoutes);
app.route("/api/v1/bot", botRoutes);

const knownPaths = new Set([
  "/health",
  "/ready",
  "/api/v1/status",
  "/api/v1/version",
  "/api/v1/config/public",
  "/api/v1/services",
  "/api/v1/openapi.json",
  "/api/v1/account",
  "/api/v1/auth/telegram/mini-app",
  "/api/v1/auth/web/start",
  "/api/v1/auth/web/callback",
  "/api/v1/auth/telegram/bot/session",
  "/api/v1/auth/recovery/telegram/issue",
  "/api/v1/auth/recovery/telegram/complete",
  "/api/v1/auth/logout",
  "/api/v1/auth/logout-all",
  "/api/v1/account/onboarding",
  "/api/v1/account/profile",
  "/api/v1/account/consents",
  "/api/v1/account/sessions",
  "/api/v1/account/security-events",
  "/api/v1/account/export",
  "/api/v1/account/deletion",
  "/api/v1/account/financial-context",
  "/api/v1/admin/auth/totp/setup",
  "/api/v1/admin/auth/totp/confirm",
  "/api/v1/admin/auth/totp/verify",
  "/api/v1/admin/auth/context",
  "/api/v1/admin/panel/dashboard",
  "/api/v1/admin/panel/users",
  "/api/v1/admin/panel/security/roles",
  "/api/v1/admin/panel/security/overview",
  "/api/v1/admin/panel/infrastructure",
  "/api/v1/admin/panel/analytics",
  "/api/v1/admin/panel/settings",
  "/api/v1/admin/panel/support/tickets",
  "/api/v1/admin/panel/notifications/status",
  "/api/v1/admin/panel/development/tracker",
  "/api/v1/financial/balance",
  "/api/v1/financial/ledger",
  "/api/v1/financial/subscription",
  "/api/v1/financial/costs/estimate",
  "/api/v1/financial/reservations",
  "/api/v1/financial/promos/redeem",
  "/api/v1/financial/referrals/code",
  "/api/v1/financial/referrals/apply",
  "/api/v1/financial/payments/intents",
  "/api/v1/admin/financial/pricing/versions",
  "/api/v1/admin/financial/grants",
  "/api/v1/admin/financial/subscriptions/grant",
  "/api/v1/admin/financial/promos",
  "/api/v1/admin/financial/compensations",
  "/api/v1/admin/financial/budgets",
  "/api/v1/admin/financial/fx-rates",
  "/api/v1/admin/financial/referrals/process",
  "/api/v1/admin/financial/reconciliation",
  "/api/v1/admin/financial/analytics",
  "/api/v1/ai/models",
  "/api/v1/ai/conversations",
  "/api/v1/ai/memory",
  "/api/v1/ai/tools",
  "/api/v1/ai/documents/upload",
  "/api/v1/ai/documents/create",
  "/api/v1/ai/voice/capabilities",
  "/api/v1/ai/legal-sources/status",
  "/api/v1/admin/ai/models",
  "/api/v1/admin/ai/emergency-disable",
  "/api/v1/admin/ai/prompts",
  "/api/v1/admin/ai/usage",
  "/api/v1/ops/ai/gemini/probe",
  "/api/v1/legal/status",
  "/api/v1/legal/search",
  "/api/v1/admin/legal/sources",
  "/api/v1/admin/legal/ingestion-runs",
  "/api/v1/admin/legal/quarantine",
  "/api/v1/admin/legal/imports",
  "/api/v1/admin/legal/reindex",
  "/api/v1/lawyers/specializations",
  "/api/v1/lawyers/directory",
  "/api/v1/lawyers/recommendations",
  "/api/v1/lawyers/professional/registration",
  "/api/v1/lawyers/professional/profile",
  "/api/v1/lawyers/professional/verification/submit",
  "/api/v1/lawyers/professional/verification/documents",
  "/api/v1/lawyers/professional/cabinet",
  "/api/v1/lawyers/favorites",
  "/api/v1/lawyers/complaints",
  "/api/v1/lawyers/appeals",
  "/api/v1/admin/lawyers/verifications",
  "/api/v1/admin/lawyers/complaints",
  "/api/v1/admin/lawyers/appeals",
  "/api/v1/admin/lawyers/moderation/actions",
  "/api/v1/admin/lawyers/statistics",
  "/api/v1/research/capabilities",
  "/api/v1/research/projects",
  "/api/v1/research/folders",
  "/api/v1/research/tags",
  "/api/v1/research/plans",
  "/api/v1/research/reports",
  "/api/v1/research/files",
  "/api/v1/admin/research/status",
  "/api/v1/admin/research/sources",
  "/api/v1/admin/research/model",
  "/api/v1/admin/research/emergency-stop",
  "/api/v1/interactive/services",
  "/api/v1/interactive/parameters",
  "/api/v1/interactive/history",
  "/api/v1/interactive/reminders",
  "/api/v1/admin/interactive/rules",
  "/api/v1/admin/interactive/parameters",
  "/api/v1/bot/updates/claim",
  "/api/v1/bot/updates/complete",
  "/api/v1/bot/updates/fail",
  "/api/v1/bot/state/get",
  "/api/v1/bot/state/set",
]);

app.notFound((context) => {
  const path = new URL(context.req.url).pathname;
  const requestId = context.get("requestId") ?? crypto.randomUUID();
  if (knownPaths.has(path)) {
    return context.json(errorResponse("METHOD_NOT_ALLOWED", "Method not allowed", requestId), 405);
  }
  return context.json(errorResponse("NOT_FOUND", "Resource not found", requestId), 404);
});

app.onError((error, context) => {
  const requestId = context.get("requestId") ?? crypto.randomUUID();
  let normalized: AppError;
  if (error instanceof AppError) normalized = error;
  else if (error instanceof ZodError) {
    normalized = new AppError("VALIDATION_ERROR", "Invalid request", {
      details: error.issues.map((issue) => ({
        path: issue.path.join("."),
        message: issue.message,
      })),
    });
  } else {
    normalized = new AppError("INTERNAL_SERVER_ERROR", "Internal server error", {
      expose: false,
      cause: error,
    });
  }

  logger.error("http_error", {
    requestId,
    environment: context.env.APP_ENV ?? "invalid",
    method: context.req.method,
    route: new URL(context.req.url).pathname,
    statusCode: normalized.status,
    errorCategory: normalized.code,
  });

  const message = normalized.expose ? normalized.message : "Internal server error";
  const details = normalized.expose ? normalized.details : undefined;
  return context.json(
    errorResponse(normalized.code, message, requestId, details),
    normalized.status as ContentfulStatusCode,
  );
});

const scheduled = async (controller: ScheduledController, env: Env): Promise<void> => {
  const abortController = new AbortController();
  const timeout = setTimeout(() => abortController.abort(), 14 * 60 * 1_000);
  const repository = new D1FinancialRepository(env.DB, {
    timeoutMs: 30_000,
    signal: abortController.signal,
  });
  try {
    const now = new Date(controller.scheduledTime);
    await repository.releaseExpiredReservations(now);
    await repository.expireDueCredits(now.toISOString());
    await repository.processSubscriptions(now);
    await repository.processReferralRewards(now);
    await new D1AIRepository(env.DB, {
      timeoutMs: 30_000,
      signal: abortController.signal,
    }).expireTemporaryConversations(now.toISOString());
    const legal = new D1LegalKnowledgeRepository(env.DB, {
      timeoutMs: 30_000,
      signal: abortController.signal,
    });
    if (controller.cron === "*/5 * * * *") {
      await runOperationalJobs(env);
    }
    if (
      controller.cron === "5 * * * *" ||
      (controller.cron === "*/5 * * * *" && now.getUTCMinutes() === 5)
    ) {
      await legal.scheduledCheck("hourly_check", now.toISOString());
    }
    if (controller.cron === "25 19 * * *") {
      await createStagingBackup(env);
      await legal.scheduledCheck("daily_sync", now.toISOString());
    }
    if (controller.cron === "10 19 * * *") {
      try {
        const rates = await new CbuFxProvider().fetchLatest(["USD", "EUR", "RUB"], now);
        for (const rate of rates) {
          await repository.recordFxRate({ ...rate, actorAccountId: null });
        }
      } catch (error) {
        console.error(
          JSON.stringify({
            level: "error",
            event: "cbu_fx_sync_failed",
            timestamp: now.toISOString(),
            environment: env.APP_ENV,
            errorCategory: error instanceof AppError ? error.code : "SERVICE_UNAVAILABLE",
          }),
        );
      }
    }
    if (controller.cron === "0 19 * * SUN") {
      await repository.grantWeeklyToActiveAccounts(now);
    }
    if (controller.cron === "15 19 * * *") {
      await new D1ResearchRepository(env.DB, {
        timeoutMs: 30_000,
        signal: abortController.signal,
      }).lifecycleSweep(now.toISOString());
    }
  } finally {
    clearTimeout(timeout);
  }
};

export default {
  fetch: (request: Request, env: Env, executionContext: ExecutionContext) =>
    app.fetch(request, env, executionContext),
  scheduled,
} satisfies ExportedHandler<Env>;
