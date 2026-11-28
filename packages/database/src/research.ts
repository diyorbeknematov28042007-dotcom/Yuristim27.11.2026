import { AppError } from "@yuristim/errors";
import { runD1Operation, type D1ExecutionPolicy } from "./execution";

export type ResearchProjectInput = {
  id: string;
  accountId: string;
  title: string;
  description: string;
  locale: "uz" | "ru" | "en";
  now: string;
};

export type ResearchPlanInput = {
  id: string;
  projectId: string;
  accountId: string;
  mode: "source_finder" | "deep_research" | "academic_research";
  topic: string;
  clarification: string | null;
  geography: string | null;
  periodFrom: string | null;
  periodTo: string | null;
  sourceTypes: string[];
  citationStyle: "apa" | "oscola" | "chicago" | "gost";
  sourceTarget: number;
  estimatedUnits: number;
  estimatedMicrocredits: number | null;
  pricingVersionId: string | null;
  status: "awaiting_approval" | "blocked";
  idempotencyKey: string;
  requestHash: string;
  now: string;
};

export class D1ResearchRepository {
  constructor(
    private readonly database: D1Database,
    private readonly policy: D1ExecutionPolicy,
  ) {}

  async hasActivePro(accountId: string, now: string): Promise<boolean> {
    const row = await runD1Operation(
      () =>
        this.database
          .prepare(
            "SELECT 1 AS active FROM subscription_contracts WHERE account_id = ?1 AND status = 'active' AND starts_at <= ?2 AND expires_at > ?2 LIMIT 1",
          )
          .bind(accountId, now)
          .first<{ active: number }>(),
      this.policy,
    );
    return row?.active === 1;
  }

  async createProject(input: ResearchProjectInput): Promise<Record<string, unknown>> {
    await runD1Operation(
      () =>
        this.database
          .prepare(
            `INSERT INTO research_projects (
              id, account_id, title, description, locale, status, storage_state, created_at, updated_at
            ) VALUES (?1, ?2, ?3, ?4, ?5, 'active', 'active', ?6, ?6)`,
          )
          .bind(input.id, input.accountId, input.title, input.description, input.locale, input.now)
          .run(),
      this.policy,
    );
    return this.project(input.accountId, input.id);
  }

  async project(accountId: string, projectId: string): Promise<Record<string, unknown>> {
    const row = await runD1Operation(
      () =>
        this.database
          .prepare(
            `SELECT id, title, description, locale, status, storage_state AS storageState,
              subscription_grace_until AS subscriptionGraceUntil,
              file_cleanup_due_at AS fileCleanupDueAt, created_at AS createdAt, updated_at AS updatedAt
             FROM research_projects WHERE id = ?1 AND account_id = ?2 AND status <> 'deleted'`,
          )
          .bind(projectId, accountId)
          .first<Record<string, unknown>>(),
      this.policy,
    );
    if (row === null) throw new AppError("NOT_FOUND", "Research project not found");
    return row;
  }

  async listProjects(accountId: string): Promise<Record<string, unknown>[]> {
    const result = await runD1Operation(
      () =>
        this.database
          .prepare(
            `SELECT id, title, description, locale, status, storage_state AS storageState,
              created_at AS createdAt, updated_at AS updatedAt
             FROM research_projects WHERE account_id = ?1 AND status <> 'deleted'
             ORDER BY updated_at DESC LIMIT 100`,
          )
          .bind(accountId)
          .all<Record<string, unknown>>(),
      this.policy,
    );
    return result.results;
  }

  async createPlan(input: ResearchPlanInput): Promise<Record<string, unknown>> {
    await this.project(input.accountId, input.projectId);
    const existing = await runD1Operation(
      () =>
        this.database
          .prepare(
            "SELECT id, request_hash FROM research_plans WHERE account_id = ?1 AND idempotency_key = ?2",
          )
          .bind(input.accountId, input.idempotencyKey)
          .first<{ id: string; request_hash: string }>(),
      this.policy,
    );
    if (existing !== null) {
      if (existing.request_hash !== input.requestHash) {
        throw new AppError("CONFLICT", "Idempotency key was already used with another request");
      }
      return this.plan(input.accountId, existing.id);
    }
    await runD1Operation(
      () =>
        this.database
          .prepare(
            `INSERT INTO research_plans (
              id, project_id, account_id, mode, topic, clarification, geography, period_from,
              period_to, source_types_json, citation_style, source_target, estimated_units,
              estimated_microcredits, pricing_version_id, status, idempotency_key, request_hash, created_at
            ) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11, ?12, ?13, ?14, ?15, ?16, ?17, ?18, ?19)`,
          )
          .bind(
            input.id,
            input.projectId,
            input.accountId,
            input.mode,
            input.topic,
            input.clarification,
            input.geography,
            input.periodFrom,
            input.periodTo,
            JSON.stringify(input.sourceTypes),
            input.citationStyle,
            input.sourceTarget,
            input.estimatedUnits,
            input.estimatedMicrocredits,
            input.pricingVersionId,
            input.status,
            input.idempotencyKey,
            input.requestHash,
            input.now,
          )
          .run(),
      this.policy,
    );
    return this.plan(input.accountId, input.id);
  }

  async plan(accountId: string, planId: string): Promise<Record<string, unknown>> {
    const row = await runD1Operation(
      () =>
        this.database
          .prepare(
            `SELECT id, project_id AS projectId, mode, topic, clarification, geography,
              period_from AS periodFrom, period_to AS periodTo, source_types_json AS sourceTypesJson,
              citation_style AS citationStyle, source_target AS sourceTarget,
              estimated_units AS estimatedUnits, estimated_microcredits AS estimatedMicrocredits,
              approved_max_microcredits AS approvedMaxMicrocredits, status, created_at AS createdAt,
              approved_at AS approvedAt
             FROM research_plans WHERE id = ?1 AND account_id = ?2`,
          )
          .bind(planId, accountId)
          .first<Record<string, unknown>>(),
      this.policy,
    );
    if (row === null) throw new AppError("NOT_FOUND", "Research plan not found");
    return row;
  }

  async activeJobCount(accountId: string): Promise<number> {
    const row = await runD1Operation(
      () =>
        this.database
          .prepare(
            "SELECT count(*) AS count FROM research_jobs WHERE account_id = ?1 AND status IN ('queued', 'running', 'paused', 'cancel_requested')",
          )
          .bind(accountId)
          .first<{ count: number }>(),
      this.policy,
    );
    return row?.count ?? 0;
  }

  async approvePlan(input: {
    accountId: string;
    planId: string;
    jobId: string;
    reservationId: string;
    maxMicrocredits: number;
    now: string;
  }): Promise<Record<string, unknown>> {
    const plan = await this.plan(input.accountId, input.planId);
    if (plan.status === "approved") {
      const existing = await runD1Operation(
        () =>
          this.database
            .prepare("SELECT id FROM research_jobs WHERE plan_id = ?1 AND account_id = ?2")
            .bind(input.planId, input.accountId)
            .first<{ id: string }>(),
        this.policy,
      );
      if (existing === null) {
        throw new AppError("SERVICE_UNAVAILABLE", "Approved research job is incomplete");
      }
      return this.job(input.accountId, existing.id);
    }
    if (plan.status !== "awaiting_approval") {
      throw new AppError("CONFLICT", "Research plan is not awaiting approval");
    }
    const projectId = String(plan.projectId);
    await runD1Operation(
      () =>
        this.database.batch([
          this.database
            .prepare(
              "UPDATE research_plans SET status = 'approved', approved_max_microcredits = ?1, approved_at = ?2 WHERE id = ?3 AND account_id = ?4 AND status = 'awaiting_approval'",
            )
            .bind(input.maxMicrocredits, input.now, input.planId, input.accountId),
          this.database
            .prepare(
              `INSERT INTO research_jobs (
                id, plan_id, project_id, account_id, status, current_step, completed_steps,
                total_steps, reservation_id, created_at, updated_at
              ) VALUES (?1, ?2, ?3, ?4, 'queued', 'queued', 0, 8, ?5, ?6, ?6)`,
            )
            .bind(
              input.jobId,
              input.planId,
              projectId,
              input.accountId,
              input.reservationId,
              input.now,
            ),
          this.database
            .prepare(
              `INSERT INTO research_job_events (id, job_id, account_id, event_type, payload_json, created_at)
               VALUES (?1, ?2, ?3, 'queued', ?4, ?5)`,
            )
            .bind(
              crypto.randomUUID(),
              input.jobId,
              input.accountId,
              JSON.stringify({ durable: true }),
              input.now,
            ),
        ]),
      this.policy,
    );
    return this.job(input.accountId, input.jobId);
  }

  async job(accountId: string, jobId: string): Promise<Record<string, unknown>> {
    const row = await runD1Operation(
      () =>
        this.database
          .prepare(
            `SELECT id, plan_id AS planId, project_id AS projectId, status, current_step AS currentStep,
              completed_steps AS completedSteps, total_steps AS totalSteps,
              discovered_sources AS discoveredSources, verified_sources AS verifiedSources,
              reservation_id AS reservationId, actual_cost_microcredits AS actualCostMicrocredits,
              error_code AS errorCode, started_at AS startedAt, finished_at AS finishedAt,
              created_at AS createdAt, updated_at AS updatedAt
             FROM research_jobs WHERE id = ?1 AND account_id = ?2`,
          )
          .bind(jobId, accountId)
          .first<Record<string, unknown>>(),
      this.policy,
    );
    if (row === null) throw new AppError("NOT_FOUND", "Research job not found");
    return row;
  }

  async cancelJob(accountId: string, jobId: string, now: string): Promise<Record<string, unknown>> {
    await this.job(accountId, jobId);
    await runD1Operation(
      () =>
        this.database.batch([
          this.database
            .prepare(
              `UPDATE research_jobs SET status = CASE
                WHEN status IN ('queued', 'running', 'paused') THEN 'cancel_requested'
                WHEN status = 'blocked' THEN 'cancelled' ELSE status END,
                finished_at = CASE WHEN status = 'blocked' THEN ?1 ELSE finished_at END,
                updated_at = ?1 WHERE id = ?2 AND account_id = ?3`,
            )
            .bind(now, jobId, accountId),
          this.database
            .prepare(
              `INSERT INTO research_job_events (id, job_id, account_id, event_type, payload_json, created_at)
               VALUES (?1, ?2, ?3, 'cancellation_requested', '{}', ?4)`,
            )
            .bind(crypto.randomUUID(), jobId, accountId, now),
        ]),
      this.policy,
    );
    return this.job(accountId, jobId);
  }

  async failQueuedJob(
    accountId: string,
    jobId: string,
    errorCode: string,
    now: string,
  ): Promise<void> {
    await runD1Operation(
      () =>
        this.database.batch([
          this.database
            .prepare(
              "UPDATE research_jobs SET status = 'failed', error_code = ?1, finished_at = ?2, updated_at = ?2 WHERE id = ?3 AND account_id = ?4 AND status = 'queued'",
            )
            .bind(errorCode, now, jobId, accountId),
          this.database
            .prepare(
              `INSERT INTO research_job_events (id, job_id, account_id, event_type, payload_json, created_at)
               VALUES (?1, ?2, ?3, 'failed', ?4, ?5)`,
            )
            .bind(crypto.randomUUID(), jobId, accountId, JSON.stringify({ errorCode }), now),
        ]),
      this.policy,
    );
  }

  async addNote(input: {
    id: string;
    projectId: string;
    accountId: string;
    title: string;
    content: string;
    now: string;
  }): Promise<Record<string, unknown>> {
    await this.project(input.accountId, input.projectId);
    await runD1Operation(
      () =>
        this.database
          .prepare(
            "INSERT INTO research_notes (id, project_id, account_id, title, content, created_at, updated_at) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?6)",
          )
          .bind(input.id, input.projectId, input.accountId, input.title, input.content, input.now)
          .run(),
      this.policy,
    );
    return {
      id: input.id,
      projectId: input.projectId,
      title: input.title,
      content: input.content,
      createdAt: input.now,
    };
  }

  async listSources(): Promise<Record<string, unknown>[]> {
    const result = await runD1Operation(
      () =>
        this.database
          .prepare(
            "SELECT code, kind, base_url AS baseUrl, enabled, verification_level AS verificationLevel, terms_note AS termsNote, updated_at AS updatedAt FROM research_source_registry ORDER BY code",
          )
          .all<Record<string, unknown>>(),
      this.policy,
    );
    return result.results;
  }

  async lifecycleSweep(
    now: string,
  ): Promise<{ readOnly: number; archived: number; filesExpired: number }> {
    const results = await runD1Operation(
      () =>
        this.database.batch([
          this.database
            .prepare(
              `UPDATE research_projects SET storage_state = 'read_only', subscription_grace_until = datetime(?1, '+30 days'), file_cleanup_due_at = datetime(?1, '+90 days'), updated_at = ?1
             WHERE storage_state = 'active' AND NOT EXISTS (
               SELECT 1 FROM subscription_contracts s WHERE s.account_id = research_projects.account_id AND s.status = 'active' AND s.expires_at > ?1
             )`,
            )
            .bind(now),
          this.database
            .prepare(
              "UPDATE research_projects SET storage_state = 'archive', updated_at = ?1 WHERE storage_state = 'read_only' AND subscription_grace_until <= ?1",
            )
            .bind(now),
          this.database
            .prepare(
              "UPDATE research_projects SET storage_state = 'files_expired', updated_at = ?1 WHERE storage_state = 'archive' AND file_cleanup_due_at <= ?1",
            )
            .bind(now),
        ]),
      this.policy,
    );
    return {
      readOnly: results[0]?.meta.changes ?? 0,
      archived: results[1]?.meta.changes ?? 0,
      filesExpired: results[2]?.meta.changes ?? 0,
    };
  }
}
