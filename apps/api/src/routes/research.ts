import { successResponse } from "@yuristim/contracts";
import type { CostEstimate } from "@yuristim/database";
import { AppError } from "@yuristim/errors";
import {
  exportBibliography,
  normalizeResearchTopic,
  researchLimits,
  researchModes,
  citationStyles,
  type NormalizedResearchSource,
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

const noteSchema = z.object({
  title: z.string().trim().min(1).max(200),
  content: z.string().max(100_000),
});

const projectOrganizationSchema = z.object({
  folderId: z.uuid().nullable().default(null),
  tagIds: z
    .array(z.uuid())
    .max(20)
    .default([])
    .transform((values) => [...new Set(values)]),
});

const sourceFromRow = (row: Record<string, unknown>): NormalizedResearchSource => ({
  provider: z
    .enum(["openalex", "crossref", "semantic_scholar", "unpaywall", "legal_knowledge", "lex_uz"])
    .parse(row.provider),
  externalId: z.string().parse(row.externalId),
  title: z.string().parse(row.title),
  authors: z.array(z.string()).parse(JSON.parse(z.string().parse(row.authorsJson))),
  publishedAt: z.string().nullable().parse(row.publishedAt),
  doi: z.string().nullable().parse(row.doi),
  officialUrl: z.string().url().parse(row.officialUrl),
  publisher: z.string().nullable().parse(row.publisher),
  abstract: z.string().nullable().parse(row.abstract),
  accessLevel: z.enum(["metadata", "abstract", "full_text"]).parse(row.accessLevel),
  openAccess: row.openAccess === null ? null : row.openAccess === 1,
  retractionStatus: z
    .enum(["not_checked", "no_signal", "retracted", "indeterminate"])
    .parse(row.retractionStatus),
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

researchRoutes.patch("/projects/:projectId", async (context) => {
  await enforceResearchFeature(context, "research_workspace");
  const input = validateInput(projectSchema, await parseJsonBody(context.req.raw));
  return context.json(
    successResponse(
      await researchRepositoryFor(context).updateProject({
        accountId: principalAccountId(context),
        projectId: context.req.param("projectId"),
        ...input,
        now: new Date().toISOString(),
      }),
      context.get("requestId"),
    ),
  );
});

researchRoutes.delete("/projects/:projectId", async (context) => {
  await enforceResearchFeature(context, "research_workspace");
  await researchRepositoryFor(context).archiveProject(
    principalAccountId(context),
    context.req.param("projectId"),
    new Date().toISOString(),
  );
  return new Response(null, { status: 204 });
});

researchRoutes.get("/projects/:projectId/memory", async (context) => {
  await enforceResearchFeature(context, "research_workspace");
  return context.json(
    successResponse(
      {
        memory: await researchRepositoryFor(context).projectMemory(
          principalAccountId(context),
          context.req.param("projectId"),
        ),
      },
      context.get("requestId"),
    ),
  );
});

researchRoutes.put("/projects/:projectId/memory", async (context) => {
  await enforceResearchFeature(context, "research_workspace");
  const input = validateInput(
    z.object({
      content: z.string().max(32_000),
      consentVersion: z.string().trim().min(1).max(64),
    }),
    await parseJsonBody(context.req.raw),
  );
  return context.json(
    successResponse(
      await researchRepositoryFor(context).upsertProjectMemory({
        accountId: principalAccountId(context),
        projectId: context.req.param("projectId"),
        ...input,
        now: new Date().toISOString(),
      }),
      context.get("requestId"),
    ),
  );
});

researchRoutes.delete("/projects/:projectId/memory", async (context) => {
  await enforceResearchFeature(context, "research_workspace");
  await researchRepositoryFor(context).deleteProjectMemory(
    principalAccountId(context),
    context.req.param("projectId"),
  );
  return new Response(null, { status: 204 });
});

researchRoutes.get("/projects/:projectId/library", async (context) => {
  await enforceResearchFeature(context, "research_workspace");
  return context.json(
    successResponse(
      {
        sources: await researchRepositoryFor(context).projectLibrary(
          principalAccountId(context),
          context.req.param("projectId"),
        ),
      },
      context.get("requestId"),
    ),
  );
});

researchRoutes.put("/projects/:projectId/organization", async (context) => {
  await enforceResearchFeature(context, "research_workspace");
  const input = validateInput(projectOrganizationSchema, await parseJsonBody(context.req.raw));
  await researchRepositoryFor(context).organizeProject({
    accountId: principalAccountId(context),
    projectId: context.req.param("projectId"),
    ...input,
    now: new Date().toISOString(),
  });
  return context.json(successResponse({ updated: true }, context.get("requestId")));
});

researchRoutes.post("/projects/:projectId/notes", async (context) => {
  await enforceResearchFeature(context, "research_workspace");
  const input = validateInput(noteSchema, await parseJsonBody(context.req.raw));
  const note = await researchRepositoryFor(context).addNote({
    id: crypto.randomUUID(),
    projectId: context.req.param("projectId"),
    accountId: principalAccountId(context),
    ...input,
    now: new Date().toISOString(),
  });
  return context.json(successResponse(note, context.get("requestId")), 201);
});

researchRoutes.get("/projects/:projectId/notes", async (context) => {
  await enforceResearchFeature(context, "research_workspace");
  return context.json(
    successResponse(
      {
        notes: await researchRepositoryFor(context).listNotes(
          principalAccountId(context),
          context.req.param("projectId"),
        ),
      },
      context.get("requestId"),
    ),
  );
});

researchRoutes.patch("/notes/:noteId", async (context) => {
  await enforceResearchFeature(context, "research_workspace");
  const input = validateInput(noteSchema, await parseJsonBody(context.req.raw));
  return context.json(
    successResponse(
      await researchRepositoryFor(context).updateNote({
        accountId: principalAccountId(context),
        noteId: context.req.param("noteId"),
        ...input,
        now: new Date().toISOString(),
      }),
      context.get("requestId"),
    ),
  );
});

researchRoutes.delete("/notes/:noteId", async (context) => {
  await enforceResearchFeature(context, "research_workspace");
  await researchRepositoryFor(context).deleteNote(
    principalAccountId(context),
    context.req.param("noteId"),
  );
  return new Response(null, { status: 204 });
});

researchRoutes.get("/folders", async (context) => {
  await enforceResearchFeature(context, "research_workspace");
  return context.json(
    successResponse(
      { folders: await researchRepositoryFor(context).listFolders(principalAccountId(context)) },
      context.get("requestId"),
    ),
  );
});

researchRoutes.post("/folders", async (context) => {
  await enforceResearchFeature(context, "research_workspace");
  const input = validateInput(
    z.object({ name: z.string().trim().min(1).max(100) }),
    await parseJsonBody(context.req.raw),
  );
  return context.json(
    successResponse(
      await researchRepositoryFor(context).createFolder(
        principalAccountId(context),
        input.name,
        new Date().toISOString(),
      ),
      context.get("requestId"),
    ),
    201,
  );
});

researchRoutes.get("/tags", async (context) => {
  await enforceResearchFeature(context, "research_workspace");
  return context.json(
    successResponse(
      { tags: await researchRepositoryFor(context).listTags(principalAccountId(context)) },
      context.get("requestId"),
    ),
  );
});

researchRoutes.post("/tags", async (context) => {
  await enforceResearchFeature(context, "research_workspace");
  const input = validateInput(
    z.object({ name: z.string().trim().min(1).max(50) }),
    await parseJsonBody(context.req.raw),
  );
  return context.json(
    successResponse(
      await researchRepositoryFor(context).createTag(
        principalAccountId(context),
        input.name,
        new Date().toISOString(),
      ),
      context.get("requestId"),
    ),
    201,
  );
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
  let approval: Awaited<ReturnType<typeof repository.approvePlan>>;
  try {
    approval = await repository.approvePlan({
      accountId,
      planId: String(plan.id),
      jobId,
      reservationId: reservation.id,
      maxMicrocredits: input.maxMicrocredits,
      now: now.toISOString(),
    });
  } catch (cause) {
    if (reservation.created) {
      await financial.cancelReservation({
        reservationId: reservation.id,
        accountId,
        idempotencyKey: `research-approval-failure:${reservation.id}`,
        requestHash: await stableRequestHash({
          reservationId: reservation.id,
          reason: "approval_failure",
        }),
        now: new Date().toISOString(),
      });
    }
    throw cause;
  }
  if (!approval.created) {
    return context.json(successResponse({ job: approval.job }, context.get("requestId")), 202);
  }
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
  return context.json(successResponse({ job: approval.job }, context.get("requestId")), 202);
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

researchRoutes.post("/jobs/:jobId/cancel", async (context) => {
  const accountId = principalAccountId(context);
  const job = await researchRepositoryFor(context).cancelJob(
    accountId,
    context.req.param("jobId"),
    new Date().toISOString(),
  );
  if (job.status === "cancelled" && job.previousStatus === "queued") {
    const reservationId = z.string().uuid().parse(job.reservationId);
    const cancelledJobId = z.string().uuid().parse(job.id);
    await financialRepositoryForResearch(context).cancelReservation({
      reservationId,
      accountId,
      idempotencyKey: `research-user-cancel:${cancelledJobId}`,
      requestHash: await stableRequestHash({
        jobId: cancelledJobId,
        reason: "user_cancelled_before_start",
      }),
      now: new Date().toISOString(),
    });
  }
  return context.json(successResponse(job, context.get("requestId")), 202);
});

researchRoutes.post("/files", () => {
  throw new AppError("FEATURE_DISABLED", "Private R2 research storage is unavailable");
});

researchRoutes.get("/reports", async (context) => {
  await enforceResearchFeature(context, "research_workspace");
  const projectId = context.req.query("projectId");
  if (projectId !== undefined) z.uuid().parse(projectId);
  return context.json(
    successResponse(
      {
        reports: await researchRepositoryFor(context).listReports(
          principalAccountId(context),
          projectId,
        ),
      },
      context.get("requestId"),
    ),
  );
});

researchRoutes.get("/reports/:reportId", async (context) => {
  await enforceResearchFeature(context, "research_workspace");
  return context.json(
    successResponse(
      await researchRepositoryFor(context).report(
        principalAccountId(context),
        context.req.param("reportId"),
      ),
      context.get("requestId"),
    ),
  );
});

researchRoutes.get("/reports/:reportId/versions", async (context) => {
  await enforceResearchFeature(context, "research_workspace");
  return context.json(
    successResponse(
      {
        versions: await researchRepositoryFor(context).reportVersions(
          principalAccountId(context),
          context.req.param("reportId"),
        ),
      },
      context.get("requestId"),
    ),
  );
});

researchRoutes.patch("/reports/:reportId", async (context) => {
  await enforceResearchFeature(context, "research_workspace");
  const input = validateInput(
    z.object({
      title: z.string().trim().min(1).max(300),
      contentMarkdown: z.string().max(1_000_000),
    }),
    await parseJsonBody(context.req.raw),
  );
  return context.json(
    successResponse(
      await researchRepositoryFor(context).appendReportVersion({
        accountId: principalAccountId(context),
        reportId: context.req.param("reportId"),
        ...input,
        contentHash: await stableRequestHash(input.contentMarkdown),
        now: new Date().toISOString(),
      }),
      context.get("requestId"),
    ),
  );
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
  const repository = researchRepositoryFor(context);
  const accountId = principalAccountId(context);
  const report = await repository.report(accountId, context.req.param("reportId"));
  if (report.jobStatus !== "completed") {
    throw new AppError("CONFLICT", "Only a completed research report can be exported");
  }
  const sources = (await repository.reportSources(accountId, context.req.param("reportId"))).map(
    sourceFromRow,
  );
  if (sources.length === 0) {
    await repository.recordCitationAudit({
      accountId,
      reportId: context.req.param("reportId"),
      status: "blocked",
      checkedSources: 0,
      issues: ["no_verified_included_sources"],
      now: new Date().toISOString(),
    });
    throw new AppError("CONFLICT", "No verified included sources are available for audited export");
  }
  await repository.recordCitationAudit({
    accountId,
    reportId: context.req.param("reportId"),
    status: "passed",
    checkedSources: sources.length,
    issues: [],
    now: new Date().toISOString(),
  });
  let contentText = z.string().parse(report.contentMarkdown);
  if (input.format === "bibtex" || input.format === "ris") {
    contentText = exportBibliography(sources, input.format);
  }
  const exportRecord = await repository.createInlineExport({
    accountId,
    reportId: context.req.param("reportId"),
    format: input.format,
    contentText,
    now: new Date().toISOString(),
  });
  return context.json(successResponse(exportRecord, context.get("requestId")), 201);
});
