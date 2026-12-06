import { successResponse } from "@yuristim/contracts";
import { AppError } from "@yuristim/errors";
import {
  blockedCalculation,
  calculateAlimony,
  calculateDeadline,
  calculateInheritance,
  calculateLabor,
  calculateMortgage,
  calculateVersionedMoneyRule,
  determineJurisdiction,
  interactiveServiceCodes,
  type CalculationOutput,
  type InteractiveServiceCode,
  type ParameterSnapshot,
  type RuleSnapshot,
  type CalendarSnapshot,
} from "@yuristim/interactive";
import { enforceRateLimit, sha256Hex } from "@yuristim/security";
import { parseJsonBody } from "@yuristim/validation";
import { Hono } from "hono";
import type { MiddlewareHandler } from "hono";
import {
  activeAccountMiddleware,
  csrfMiddleware,
  sessionAuthenticationMiddleware,
} from "../middleware/authentication";
import { repositoryFor as accountRepositoryFor } from "../services/auth";
import { enforceInteractiveServices, interactiveRepositoryFor } from "../services/interactive";
import type { AppBindings } from "../types";

const serviceSet = new Set<string>(interactiveServiceCodes);
const localeValue = (value: string | undefined): "uz" | "ru" | "en" => {
  if (value === undefined) return "uz";
  if (value === "uz" || value === "ru" || value === "en") return value;
  throw new AppError("VALIDATION_ERROR", "locale must be uz, ru or en");
};
const RULE_BY_SERVICE: Record<InteractiveServiceCode, string> = {
  alimony: "alimony.core",
  state_duty: "state_duty.registry",
  labor: "labor.compensation",
  deadline: "deadline.fpc.general",
  inheritance: "inheritance.core",
  fine: "fine.registry",
  jurisdiction: "jurisdiction.fpc.core",
  mortgage: "mortgage.math",
};

const requestObject = async (request: Request): Promise<Record<string, unknown>> => {
  const raw = await parseJsonBody(request);
  if (typeof raw !== "object" || raw === null || Array.isArray(raw)) {
    throw new AppError("VALIDATION_ERROR", "Request body must be an object");
  }
  return raw as Record<string, unknown>;
};

const asOfValue = (input: Record<string, unknown>): string => {
  if (input.asOf === undefined) return new Date().toISOString();
  if (typeof input.asOf !== "string" || !Number.isFinite(Date.parse(input.asOf))) {
    throw new AppError("VALIDATION_ERROR", "Invalid asOf date");
  }
  return new Date(input.asOf).toISOString();
};

const requireParameter = (parameter: ParameterSnapshot | null, code: string): ParameterSnapshot => {
  if (parameter === null) {
    throw new AppError("FEATURE_DISABLED", `Approved ${code} parameter is unavailable`);
  }
  return parameter;
};

const execute = async (
  service: InteractiveServiceCode,
  input: Record<string, unknown>,
  rule: RuleSnapshot,
  parameter: (code: string) => Promise<ParameterSnapshot | null>,
  holidays: () => Promise<string[] | CalendarSnapshot>,
): Promise<CalculationOutput> => {
  try {
    if (service === "alimony") {
      return calculateAlimony(input, rule, requireParameter(await parameter("MHEKM"), "MHEKM"));
    }
    if (service === "state_duty" || service === "fine") {
      return calculateVersionedMoneyRule(
        service,
        input,
        rule,
        requireParameter(await parameter("BHM"), "BHM"),
      );
    }
    if (service === "labor") {
      if (input.operation === "delayed_payment") {
        return blockedCalculation(
          service,
          "delayed_payment",
          "verified_delayed_payment_compensation_rule_unavailable",
          rule.effectiveFrom,
          localeValue(typeof input.locale === "string" ? input.locale : undefined),
        );
      }
      return calculateLabor(input, rule);
    }
    if (service === "deadline") return calculateDeadline(input, rule, await holidays());
    if (service === "inheritance") return calculateInheritance(input, rule);
    if (service === "jurisdiction") return determineJurisdiction(input, rule);
    return calculateMortgage(input, rule);
  } catch (error) {
    if (error instanceof AppError) throw error;
    throw new AppError(
      "VALIDATION_ERROR",
      error instanceof Error ? error.message : "Invalid input",
    );
  }
};

export const interactiveRoutes = new Hono<AppBindings>();
interactiveRoutes.use("*", sessionAuthenticationMiddleware);
interactiveRoutes.use("*", csrfMiddleware);
interactiveRoutes.use("*", activeAccountMiddleware);
const interactiveFeatureMiddleware: MiddlewareHandler<AppBindings> = async (context, next) => {
  await enforceInteractiveServices(context);
  await next();
};
interactiveRoutes.use("*", interactiveFeatureMiddleware);

interactiveRoutes.get("/services", async (context) =>
  context.json(
    successResponse(
      {
        services: await interactiveRepositoryFor(context).services(
          localeValue(context.req.query("locale")),
        ),
        pricing: { creditCost: 0, freeFor: ["free", "pro"] },
        engine: "deterministic_typescript",
        aiUsed: false,
      },
      context.get("requestId"),
    ),
  ),
);

interactiveRoutes.get("/parameters", async (context) => {
  const asOf = asOfValue({ asOf: context.req.query("asOf") });
  const locale = localeValue(context.req.query("locale"));
  return context.json(
    successResponse(
      {
        asOf,
        locale,
        parameters: await interactiveRepositoryFor(context).parameters(asOf, locale),
      },
      context.get("requestId"),
    ),
  );
});

interactiveRoutes.post("/calculate/:service", async (context) => {
  const principal = context.get("principal");
  if (principal === undefined) throw new AppError("UNAUTHORIZED", "Authentication required");
  const serviceValue = context.req.param("service");
  if (!serviceSet.has(serviceValue))
    throw new AppError("NOT_FOUND", "Interactive service not found");
  const service = serviceValue as InteractiveServiceCode;
  const idempotencyKey = context.req.header("idempotency-key")?.trim();
  if (idempotencyKey === undefined || idempotencyKey.length < 8 || idempotencyKey.length > 128) {
    throw new AppError("VALIDATION_ERROR", "A valid Idempotency-Key is required");
  }
  const input = await requestObject(context.req.raw);
  const asOf = asOfValue(input);
  const inputJson = JSON.stringify(input);
  if (inputJson.length > 200_000) throw new AppError("PAYLOAD_TOO_LARGE", "Input is too large");
  const inputHash = await sha256Hex(`${service}:${inputJson}`);
  const repository = interactiveRepositoryFor(context);
  const existing = await repository.calculationByIdempotency(principal.accountId, idempotencyKey);
  if (existing !== null) {
    if (existing.inputHash !== inputHash) {
      throw new AppError("CONFLICT", "Idempotency-Key was already used for another input");
    }
    return context.json(successResponse(existing.result, context.get("requestId")));
  }
  const decision = await accountRepositoryFor(context).checkRateLimit({
    keyHash: await sha256Hex(`interactive:${principal.accountId}`),
    scope: "interactive_calculation",
    nowSeconds: Math.floor(Date.now() / 1_000),
    windowSeconds: 60,
    maximum: 60,
  });
  enforceRateLimit(decision);

  const requestedRule =
    (service === "state_duty" || service === "fine") && typeof input.ruleCode === "string"
      ? input.ruleCode
      : RULE_BY_SERVICE[service];
  const rule = await repository.activeRule(requestedRule, service, asOf);
  const operation = typeof input.operation === "string" ? input.operation : "calculate";
  const result =
    rule === null
      ? blockedCalculation(
          service,
          operation,
          "approved_rule_version_unavailable",
          asOf,
          localeValue(typeof input.locale === "string" ? input.locale : undefined),
        )
      : await execute(
          service,
          input,
          rule,
          (code) => repository.parameter(code, asOf),
          () =>
            repository.calendar(
              typeof input.startDate === "string" ? input.startDate : asOf,
              input.workweek === 6 ? 6 : 5,
            ),
        );
  const resultJson = JSON.stringify(result);
  await repository.recordCalculation({
    id: crypto.randomUUID(),
    accountId: principal.accountId,
    serviceCode: service,
    operation,
    status: result.status,
    ruleCode: rule?.code ?? null,
    ruleVersion: rule?.version ?? null,
    inputJson,
    resultJson,
    inputHash,
    idempotencyKey,
    effectiveAt: result.effectiveAt,
    createdAt: new Date().toISOString(),
  });
  return context.json(successResponse(result, context.get("requestId")), 201);
});

interactiveRoutes.get("/history", async (context) => {
  const principal = context.get("principal");
  if (principal === undefined) throw new AppError("UNAUTHORIZED", "Authentication required");
  const limit = Number(context.req.query("limit") ?? "25");
  if (!Number.isInteger(limit) || limit < 1 || limit > 100) {
    throw new AppError("VALIDATION_ERROR", "Invalid history limit");
  }
  return context.json(
    successResponse(
      { items: await interactiveRepositoryFor(context).history(principal.accountId, limit) },
      context.get("requestId"),
    ),
  );
});

interactiveRoutes.get("/reminders", async (context) => {
  const principal = context.get("principal");
  if (principal === undefined) throw new AppError("UNAUTHORIZED", "Authentication required");
  return context.json(
    successResponse(
      {
        items: await interactiveRepositoryFor(context).reminders(principal.accountId),
        delivery: "blocked_notification_adapter_not_configured",
      },
      context.get("requestId"),
    ),
  );
});

interactiveRoutes.post("/reminders", async (context) => {
  const principal = context.get("principal");
  if (principal === undefined) throw new AppError("UNAUTHORIZED", "Authentication required");
  const input = await requestObject(context.req.raw);
  if (
    typeof input.title !== "string" ||
    input.title.trim().length < 1 ||
    input.title.trim().length > 200 ||
    typeof input.remindAt !== "string" ||
    !Number.isFinite(Date.parse(input.remindAt)) ||
    !Array.isArray(input.offsetsDays) ||
    input.offsetsDays.some(
      (value) => !Number.isInteger(value) || (value as number) < 0 || (value as number) > 365,
    )
  ) {
    throw new AppError("VALIDATION_ERROR", "Invalid reminder");
  }
  const offsets = [...new Set(input.offsetsDays as number[])];
  if (offsets.length > 5) throw new AppError("VALIDATION_ERROR", "Too many reminder offsets");
  const id = crypto.randomUUID();
  await interactiveRepositoryFor(context).createReminder({
    id,
    accountId: principal.accountId,
    calculationId: typeof input.calculationId === "string" ? input.calculationId : null,
    title: input.title.trim(),
    remindAt: new Date(input.remindAt).toISOString(),
    offsetsJson: JSON.stringify(offsets),
    createdAt: new Date().toISOString(),
  });
  return context.json(
    successResponse(
      { id, status: "blocked_notification", blocker: "notification_adapter_not_configured" },
      context.get("requestId"),
    ),
    201,
  );
});

interactiveRoutes.delete("/reminders/:id", async (context) => {
  const principal = context.get("principal");
  if (principal === undefined) throw new AppError("UNAUTHORIZED", "Authentication required");
  const cancelled = await interactiveRepositoryFor(context).cancelReminder(
    principal.accountId,
    context.req.param("id"),
  );
  if (!cancelled) throw new AppError("NOT_FOUND", "Reminder not found");
  return context.json(successResponse({ cancelled: true }, context.get("requestId")));
});
