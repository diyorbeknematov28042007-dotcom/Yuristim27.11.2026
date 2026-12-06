import { D1FinancialRepository } from "@yuristim/database";
import type { AppBindings } from "../types";
import { executeResearchTask } from "./research-executor";
import { PrivateStorage } from "./private-storage";
import { DurableTasks, executeAccountExport } from "./durable-tasks";
export const recordOperationalCheck = async (
  db: D1Database,
  name: string,
  status: "passed" | "failed" | "blocked",
  details: Record<string, number | string | boolean> = {},
): Promise<void> => {
  const now = new Date().toISOString();
  await db
    .prepare(
      "INSERT INTO operational_checks(name,status,checked_at,details_json) VALUES(?1,?2,?3,?4) ON CONFLICT(name) DO UPDATE SET status=excluded.status,checked_at=excluded.checked_at,details_json=excluded.details_json",
    )
    .bind(name, status, now, JSON.stringify(details))
    .run();
  if (status === "passed") {
    await db
      .prepare(
        "UPDATE operational_incidents SET status='resolved',updated_at=?1 WHERE fingerprint=?2 AND status='open'",
      )
      .bind(now, name)
      .run();
  } else {
    await db
      .prepare(
        "INSERT INTO operational_incidents(id,fingerprint,kind,status,opened_at,updated_at,delivery_status) VALUES(?1,?2,?2,'open',?3,?3,'blocked') ON CONFLICT(fingerprint) DO UPDATE SET status='open',updated_at=excluded.updated_at",
      )
      .bind(crypto.randomUUID(), name, now)
      .run();
  }
};
export const runOperationalJobs = async (env: AppBindings["Bindings"]): Promise<void> => {
  const enabled = await env.DB.prepare(
    "SELECT enabled FROM feature_flags WHERE key='operational_monitoring'",
  ).first<{ enabled: number }>();
  if (enabled?.enabled !== 1) return;
  const tasks = new DurableTasks(env.DB);
  const task = await tasks.claim();
  if (task) {
    try {
      if (task.kind === "account_export") await executeAccountExport(task, tasks, env);
      else await executeResearchTask(task, tasks, env);
    } catch {
      if (task.kind === "research" && task.step === "provider_result")
        await tasks.park(task, "provider_result_requires_review");
      else await tasks.retry(task);
      if (task.kind === "research")
        await env.DB.prepare(
          "UPDATE research_jobs SET status='paused',error_code=?1 WHERE id=?2 AND account_id=?3 AND status NOT IN ('completed','cancelled')",
        )
          .bind(
            task.step === "provider_started" ? "provider_outcome_unknown" : "research_step_retry",
            task.entity_id,
            task.account_id,
          )
          .run();
    }
  }
  // Repair metadata after a committed task acknowledgement if a later response was interrupted.
  await env.DB.prepare(
    "UPDATE privacy_requests SET status='completed',completed_at=COALESCE(completed_at,?1),expires_at=COALESCE(expires_at,?2) WHERE request_type='export' AND EXISTS(SELECT 1 FROM durable_tasks t WHERE t.kind='account_export' AND t.entity_id=privacy_requests.id AND t.account_id=privacy_requests.account_id AND t.status='completed')",
  )
    .bind(new Date().toISOString(), new Date(Date.now() + 86400000).toISOString())
    .run();
  if (env.PRIVATE_FILES && env.AUTH_ENCRYPTION_KEY)
    await new PrivateStorage(env.DB, env.PRIVATE_FILES, env.AUTH_ENCRYPTION_KEY).sweep();
  const fk = await env.DB.prepare("PRAGMA foreign_key_check").all();
  await recordOperationalCheck(env.DB, "foreign_keys", fk.results.length ? "failed" : "passed", {
    violations: fk.results.length,
  });
  const reconcile = await new D1FinancialRepository(env.DB, {
    timeoutMs: 30000,
    signal: AbortSignal.timeout(30000),
  }).reconcile(null);
  await recordOperationalCheck(
    env.DB,
    "ledger_reconciliation",
    reconcile.status === "passed" ? "passed" : "failed",
  );
  const unknown = await env.DB.prepare(
    "SELECT count(*) AS n FROM durable_tasks WHERE status IN ('failed','reconciliation_required')",
  ).first<{ n: number }>();
  await recordOperationalCheck(
    env.DB,
    "durable_tasks",
    (unknown?.n ?? 0) > 0 ? "failed" : "passed",
    { unresolved: unknown?.n ?? 0 },
  );
  const backup = await env.DB.prepare(
    "SELECT checked_at,status FROM operational_checks WHERE name='daily_backup'",
  ).first<{ checked_at: string; status: string }>();
  await recordOperationalCheck(
    env.DB,
    "backup_freshness",
    backup?.status === "passed" && Date.parse(backup.checked_at) > Date.now() - 26 * 3600000
      ? "passed"
      : "blocked",
  );
};
