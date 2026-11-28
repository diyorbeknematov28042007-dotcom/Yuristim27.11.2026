import { successResponse } from "@yuristim/contracts";
import type { CostEstimate } from "@yuristim/database";
import { AppError } from "@yuristim/errors";
import {
  normalizeResearchTopic,
  researchLimits,
  researchModes,
  citationStyles,
} from "@yuristim/research";
import { parseJsonBody, validateInput } from "@yuristim/validation";
import { Hono } from "hono";
import { z } from "zod";
import {
  activeAccountMiddleware,
  csrfMiddleware,
  sessionAuthenticationMiddleware,
} from "../middleware/authentication";
import { requireIdempotencyKey } from "../services/financial";
import {
  assertActivePro,
  assertExecutionPrerequisites,
  enforceResearchFeature,
  financialRepositoryForResearch,
  principalAccountId,
  researchCapabilities,
  researchRepositoryFor,
  stableRequestHash,
} from "../services/research";
import type { AppBindings } from "../types";

const projectSchema = z.object({
  title: z.string().trim().min(1).max(200),
  description: z.string().trim().max(4000).default(""),
  locale: z.enum(["uz", "ru", "en"]).default("uz"),
});

const planSchema = z.object({
  projectId: z.uuid(),
  mode: z.enum(researchModes),
  topic: z.string().trim().min(3).max(500),
  clarification: z.string().trim().max(4000).nullable().default(null),
  geography: z.string().trim().max(200).nullable().default(null),
  periodFrom: z.iso.date().nullable().default(null),
  periodTo: z.iso.date().nullable().default(null),
  sourceTypes: z
    .array(z.enum(["academic", "legal", "judicial", "official", "statistics", "internet"]))
    .min(1)
    .max(6),
  citationStyle: z.enum(citationStyles),
  sourceTarget: z.number().int().min(1).max(300).optional(),
});

const approvalSchema = z.object({
  maxMicrocredits: z.number().int().positive().max(Number.MAX_SAFE_INTEGER),
});

export const researchRoutes = new Hono<AppBindings>();
researchRoutes.use("*", sessionAuthenticationMiddleware);
researchRoutes.use("*", csrfMiddleware);
researchRoutes.use("*", activeAccountMiddleware);

researchRoutes.get("/capabilities", async (context) =>
  context.json(successResponse(await researchCapabilities(context), context.get("requestId"))),
);

researchRoutes.get("/projects", async (context) => {
  await enforceResearchFeature(context, "research_workspace");
  return context.json(
    successResponse(
      { projects: await researchRepositoryFor(context).listProjects(principalAccountId(context)) },
      context.get("requestId"),
    ),
  );
});

researchRoutes.post("/projects", async (context) => {
  await enforceResearchFeature(context, "research_workspace");
  const input = validateInput(projectSchema, await parseJsonBody(context.req.raw));
  const project = await researchRepositoryFor(context).createProject({
    id: crypto.randomUUID(),
    accountId: principalAccountId(context),
    ...input,
    now: new Date().toISOString(),
  });
  return context.json(successResponse(project, context.get("requestId")), 201);
});

researchRoutes.get("/projects/:projectId", async (context) => {
  await enforceResearchFeature(context, "research_workspace");
  return context.json(
    successResponse(
      await researchRepositoryFor(context).project(
        principalAccountId(context),
        context.req.param("projectId"),
      ),
      context.get("requestId"),
    ),
  );
});

researchRoutes.post("/projects/:projectId/notes", async (context) => {
  await enforceResearchFeature(context, "research_workspace");
  const input = validateInput(
    z.object({ title: z.string().trim().min(1).max(200), content: z.string().max(100_000) }),
    await parseJsonBody(context.req.raw),
  );
  const note = await researchRepositoryFor(context).addNote({
    id: crypto.randomUUID(),
    projectId: context.req.param("projectId"),
    accountId: principalAccountId(context),
    ...input,
    now: new Date().toISOString(),
  });
  return context.json(successResponse(note, context.get("requestId")), 201);
});

researchRoutes.post("/plans", async (context) => {
  await enforceResearchFeature(context, "research_workspace");
  await assertActivePro(context);
  const input = validateInput(planSchema, await parseJsonBody(context.req.raw));
  const topic = normalizeResearchTopic(input.topic);
  const accountId = principalAccountId(context);
  const idempotencyKey = requireIdempotencyKey(context);
  const sourceTarget = input.sourceTarget ?? researchLimits.sourceTargets[input.mode];
  const estimatedUnits = sourceTarget;
  let estimate: CostEstimate | null = null;
  try {
    estimate = await financialRepositoryForResearch(context).estimateCost(
      "research.openai.reasoning",
      estimatedUnits,
    );
  } catch (error) {
    if (!(error instanceof AppError) || error.code !== "SERVICE_UNAVAILABLE") throw error;
  }
  const requestValue = { ...input, topic, sourceTarget };
  const plan = await researchRepositoryFor(context).createPlan({
    id: crypto.randomUUID(),
    projectId: input.projectId,
    accountId,
    mode: input.mode,
    topic,
    clarification: input.clarification,
    geography: input.geography,
    periodFrom: input.periodFrom,
    periodTo: input.periodTo,
    sourceTypes: input.sourceTypes,
    citationStyle: input.citationStyle,
    sourceTarget,
    estimatedUnits,
    estimatedMicrocredits: estimate?.chargeMicrocredits ?? null,
    pricingVersionId: estimate?.priceVersionId ?? null,
    status: estimate === null ? "blocked" : "awaiting_approval",
    idempotencyKey,
    requestHash: await stableRequestHash(requestValue),
    now: new Date().toISOString(),
  });
  return context.json(
    successResponse(
      {
        plan,
        approvalRequired: estimate !== null,
        blocker: estimate === null ? "verified_research_pricing_unavailable" : null,
      },
      context.get("requestId"),
    ),
    201,
  );
});

researchRoutes.get("/plans/:planId", async (context) =>
  context.json(
    successResponse(
      await researchRepositoryFor(context).plan(
        principalAccountId(context),
        context.req.param("planId"),
      ),
      context.get("requestId"),
    ),
  ),
);

researchRoutes.post("/plans/:planId/approve", async (context) => {
  await assertActivePro(context);
  await assertExecutionPrerequisites(context);
  const input = validateInput(approvalSchema, await parseJsonBody(context.req.raw));
  const repository = researchRepositoryFor(context);
  const accountId = principalAccountId(context);
  if ((await repository.activeJobCount(accountId)) >= researchLimits.concurrentJobs) {
    throw new AppError("CONFLICT", "Parallel research limit reached");
  }
  const plan = await repository.plan(accountId, context.req.param("planId"));
  const estimated = Number(plan.estimatedMicrocredits ?? 0);
  if (!Number.isSafeInteger(estimated) || estimated <= 0) {
    throw new AppError("SERVICE_UNAVAILABLE", "Verified research estimate is unavailable");
  }
  if (input.maxMicrocredits < estimated) {
    throw new AppError("CONFLICT", "Approved budget is lower than the verified estimate");
  }
  const idempotencyKey = requireIdempotencyKey(context);
  const financial = financialRepositoryForResearch(context);
  const estimate = await financial.estimateCost(
    "research.openai.reasoning",
    Number(plan.estimatedUnits),
  );
  const now = new Date();
  const requestHash = await stableRequestHash({ planId: plan.id, ...input });
  const reservation = await financial.createReservation({
    accountId,
    idempotencyKey: `research:${idempotencyKey}`,
    requestHash,
    estimate,
    maxMicrocredits: input.maxMicrocredits,
    expiresAt: new Date(now.getTime() + 24 * 60 * 60 * 1000).toISOString(),
    now: now.toISOString(),
  });
  const jobId = crypto.randomUUID();
  const job = await repository.approvePlan({
    accountId,
    planId: String(plan.id),
    jobId,
    reservationId: reservation.id,
    maxMicrocredits: input.maxMicrocredits,
    now: now.toISOString(),
  });
  try {
    await context.env.RESEARCH_JOBS?.send({ jobId, accountId, planId: plan.id });
  } catch (cause) {
    await financial.cancelReservation({
      reservationId: reservation.id,
      accountId,
      idempotencyKey: `research-queue-failure:${jobId}`,
      requestHash: await stableRequestHash({ jobId, reason: "queue_failure" }),
      now: new Date().toISOString(),
    });
    await repository.failQueuedJob(
      accountId,
      jobId,
      "queue_delivery_failed",
      new Date().toISOString(),
    );
    throw new AppError("SERVICE_UNAVAILABLE", "Research job could not be queued", { cause });
  }
  return context.json(successResponse({ job }, context.get("requestId")), 202);
});

researchRoutes.get("/jobs/:jobId", async (context) =>
  context.json(
    successResponse(
      await researchRepositoryFor(context).job(
        principalAccountId(context),
        context.req.param("jobId"),
      ),
      context.get("requestId"),
    ),
  ),
);

researchRoutes.post("/jobs/:jobId/cancel", async (context) =>
  context.json(
    successResponse(
      await researchRepositoryFor(context).cancelJob(
        principalAccountId(context),
        context.req.param("jobId"),
        new Date().toISOString(),
      ),
      context.get("requestId"),
    ),
    202,
  ),
);

researchRoutes.post("/files", () => {
  throw new AppError("FEATURE_DISABLED", "Private R2 research storage is unavailable");
});

researchRoutes.post("/reports/:reportId/exports", async (context) => {
  await enforceResearchFeature(context, "research_exports");
  const input = validateInput(
    z.object({ format: z.enum(["pdf", "docx", "bibtex", "ris", "txt", "markdown"]) }),
    await parseJsonBody(context.req.raw),
  );
  if (input.format === "pdf" || input.format === "docx") {
    throw new AppError("FEATURE_DISABLED", "Binary export requires private R2 storage");
  }
  throw new AppError("SERVICE_UNAVAILABLE", "A completed verified report is required for export");
});
