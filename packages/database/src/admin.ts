import { AppError } from "@yuristim/errors";
import { runD1Operation, type D1ExecutionPolicy } from "./execution";

type CountRow = { value: number };

const safeNumber = (value: number | null | undefined): number =>
  Number.isFinite(value) ? (value ?? 0) : 0;

export type AdminUserFilter = {
  query?: string;
  status?: string;
  plan?: "free" | "pro";
  limit: number;
  offset: number;
};

export class D1AdminRepository {
  constructor(
    private readonly database: D1Database,
    private readonly policy: D1ExecutionPolicy,
  ) {}

  private async scalar(sql: string, ...bindings: unknown[]): Promise<number> {
    const row = await runD1Operation(
      () =>
        this.database
          .prepare(sql)
          .bind(...bindings)
          .first<CountRow>(),
      this.policy,
    );
    return safeNumber(row?.value);
  }

  async dashboard(now: Date) {
    const iso = now.toISOString();
    const day = new Date(now.getTime() - 86_400_000).toISOString();
    const week = new Date(now.getTime() - 7 * 86_400_000).toISOString();
    const month = new Date(now.getTime() - 30 * 86_400_000).toISOString();

    const [
      totalUsers,
      dailyActiveUsers,
      weeklyActiveUsers,
      monthlyActiveUsers,
      newUsers,
      proSubscribers,
      aiRequests,
      creditsGranted,
      creditsConsumed,
      directApiCost,
      revenue,
      criticalAlerts,
      aiErrors,
      researchErrors,
    ] = await Promise.all([
      this.scalar("SELECT COUNT(*) AS value FROM accounts WHERE status != 'deleted'"),
      this.scalar("SELECT COUNT(*) AS value FROM accounts WHERE last_authenticated_at >= ?1", day),
      this.scalar("SELECT COUNT(*) AS value FROM accounts WHERE last_authenticated_at >= ?1", week),
      this.scalar(
        "SELECT COUNT(*) AS value FROM accounts WHERE last_authenticated_at >= ?1",
        month,
      ),
      this.scalar("SELECT COUNT(*) AS value FROM accounts WHERE created_at >= ?1", day),
      this.scalar(
        "SELECT COUNT(DISTINCT account_id) AS value FROM subscription_contracts WHERE status = 'active' AND starts_at <= ?1 AND expires_at > ?1",
        iso,
      ),
      this.scalar("SELECT COUNT(*) AS value FROM ai_runs"),
      this.scalar("SELECT COALESCE(SUM(initial_microcredits), 0) AS value FROM credit_buckets"),
      this.scalar("SELECT COALESCE(SUM(consumed_microcredits), 0) AS value FROM credit_buckets"),
      this.scalar("SELECT COALESCE(SUM(direct_cost_micro_uzs), 0) AS value FROM ai_usage_events"),
      this.scalar(
        "SELECT COALESCE(SUM(amount_uzs), 0) AS value FROM payment_intents WHERE status = 'Completed'",
      ),
      this.scalar(
        "SELECT COUNT(*) AS value FROM security_events WHERE severity = 'critical' AND created_at >= ?1",
        day,
      ),
      this.scalar(
        "SELECT COUNT(*) AS value FROM ai_runs WHERE status IN ('failed', 'reconciliation_required') AND created_at >= ?1",
        day,
      ),
      this.scalar(
        "SELECT COUNT(*) AS value FROM research_jobs WHERE status = 'failed' AND created_at >= ?1",
        day,
      ),
    ]);

    const activity = await runD1Operation(
      () =>
        this.database
          .prepare(
            `WITH RECURSIVE days(day, step) AS (
              SELECT date(?1, '-6 days'), 0
              UNION ALL SELECT date(day, '+1 day'), step + 1 FROM days WHERE step < 6
            )
            SELECT days.day,
              (SELECT COUNT(*) FROM accounts WHERE date(created_at) = days.day) AS new_users,
              (SELECT COUNT(*) FROM ai_runs WHERE date(created_at) = days.day) AS ai_requests,
              (SELECT COUNT(*) FROM auth_sessions WHERE date(last_seen_at) = days.day) AS sessions
            FROM days ORDER BY days.day`,
          )
          .bind(iso)
          .all<{ day: string; new_users: number; ai_requests: number; sessions: number }>(),
      this.policy,
    );

    const platforms = await runD1Operation(
      () =>
        this.database
          .prepare(
            "SELECT platform, COUNT(*) AS sessions FROM auth_sessions WHERE last_seen_at >= ?1 GROUP BY platform ORDER BY platform",
          )
          .bind(month)
          .all<{ platform: string; sessions: number }>(),
      this.policy,
    );

    return {
      generatedAt: iso,
      users: {
        total: totalUsers,
        dailyActive: dailyActiveUsers,
        weeklyActive: weeklyActiveUsers,
        monthlyActive: monthlyActiveUsers,
        newToday: newUsers,
        free: Math.max(0, totalUsers - proSubscribers),
        pro: proSubscribers,
      },
      ai: { requests: aiRequests, errorsLast24Hours: aiErrors },
      finance: {
        creditsGrantedMicrocredits: creditsGranted,
        creditsConsumedMicrocredits: creditsConsumed,
        directApiCostMicroUzs: directApiCost,
        revenueUzs: revenue,
        infrastructureCostUzs: null,
      },
      health: {
        database: "available" as const,
        securityAlertsLast24Hours: criticalAlerts,
        researchErrorsLast24Hours: researchErrors,
      },
      activity: activity.results.map((row) => ({
        day: row.day,
        newUsers: row.new_users,
        aiRequests: row.ai_requests,
        sessions: row.sessions,
      })),
      platforms: platforms.results,
    };
  }

  async listUsers(filter: AdminUserFilter) {
    const conditions: string[] = ["a.status != 'deleted'"];
    const bindings: unknown[] = [];
    if (filter.query !== undefined && filter.query.length > 0) {
      bindings.push(`%${filter.query.replaceAll("%", "").replaceAll("_", "")}%`);
      const index = bindings.length;
      conditions.push(
        `(a.id LIKE ?${index} OR a.display_name LIKE ?${index} OR a.telegram_username LIKE ?${index} OR a.telegram_display_name LIKE ?${index})`,
      );
    }
    if (filter.status !== undefined) {
      bindings.push(filter.status);
      conditions.push(`a.status = ?${bindings.length}`);
    }
    if (filter.plan === "pro") {
      conditions.push(
        "EXISTS (SELECT 1 FROM subscription_contracts s WHERE s.account_id = a.id AND s.status = 'active' AND s.expires_at > strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))",
      );
    } else if (filter.plan === "free") {
      conditions.push(
        "NOT EXISTS (SELECT 1 FROM subscription_contracts s WHERE s.account_id = a.id AND s.status = 'active' AND s.expires_at > strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))",
      );
    }
    const where = conditions.join(" AND ");
    const total = await this.scalar(
      `SELECT COUNT(*) AS value FROM accounts a WHERE ${where}`,
      ...bindings,
    );
    bindings.push(filter.limit, filter.offset);
    const rows = await runD1Operation(
      () =>
        this.database
          .prepare(
            `SELECT a.id, a.display_name, a.telegram_username, a.telegram_display_name,
              a.status, a.onboarding_completed, a.created_at, a.last_authenticated_at,
              COALESCE(s.locale, 'uz') AS locale,
              EXISTS (SELECT 1 FROM subscription_contracts sub WHERE sub.account_id = a.id
                AND sub.status = 'active' AND sub.expires_at > strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) AS is_pro,
              COALESCE((SELECT SUM(available_microcredits) FROM credit_buckets b
                WHERE b.account_id = a.id AND b.status = 'active'), 0) AS balance_microcredits,
              COALESCE((SELECT group_concat(role, ',') FROM account_roles r WHERE r.account_id = a.id), 'user') AS roles
            FROM accounts a LEFT JOIN account_settings s ON s.account_id = a.id
            WHERE ${where}
            ORDER BY a.created_at DESC LIMIT ?${bindings.length - 1} OFFSET ?${bindings.length}`,
          )
          .bind(...bindings)
          .all<{
            id: string;
            display_name: string | null;
            telegram_username: string | null;
            telegram_display_name: string | null;
            status: string;
            onboarding_completed: number;
            created_at: string;
            last_authenticated_at: string;
            locale: string;
            is_pro: number;
            balance_microcredits: number;
            roles: string;
          }>(),
      this.policy,
    );
    return {
      total,
      limit: filter.limit,
      offset: filter.offset,
      users: rows.results.map((row) => ({
        id: row.id,
        displayName: row.display_name ?? row.telegram_display_name ?? "Nomsiz foydalanuvchi",
        telegramUsername: row.telegram_username,
        status: row.status,
        onboardingCompleted: row.onboarding_completed === 1,
        locale: row.locale,
        plan: row.is_pro === 1 ? "pro" : "free",
        balanceMicrocredits: safeNumber(row.balance_microcredits),
        roles: row.roles.split(",").filter(Boolean),
        createdAt: row.created_at,
        lastAuthenticatedAt: row.last_authenticated_at,
      })),
    };
  }

  async userProfile(accountId: string, revealTelegramIdentity: boolean) {
    const row = await runD1Operation(
      () =>
        this.database
          .prepare(
            `SELECT a.*, COALESCE(s.locale, 'uz') AS locale,
              COALESCE((SELECT group_concat(role, ',') FROM account_roles r WHERE r.account_id = a.id), 'user') AS roles,
              COALESCE((SELECT SUM(available_microcredits) FROM credit_buckets b WHERE b.account_id = a.id), 0) AS balance_microcredits
            FROM accounts a LEFT JOIN account_settings s ON s.account_id = a.id WHERE a.id = ?1`,
          )
          .bind(accountId)
          .first<Record<string, string | number | null>>(),
      this.policy,
    );
    if (row === null) throw new AppError("NOT_FOUND", "User not found");
    const rawTelegramId = String(row["telegram_user_id"] ?? "");
    const sessions = await runD1Operation(
      () =>
        this.database
          .prepare(
            `SELECT id, platform, device_name, created_at, last_seen_at, expires_at, revoked_at
             FROM auth_sessions WHERE account_id = ?1 ORDER BY last_seen_at DESC LIMIT 25`,
          )
          .bind(accountId)
          .all(),
      this.policy,
    );
    const ledger = await runD1Operation(
      () =>
        this.database
          .prepare(
            `SELECT id, entry_type, available_delta, reserved_delta, consumed_delta, description, created_at
             FROM financial_ledger_entries WHERE account_id = ?1 ORDER BY created_at DESC LIMIT 25`,
          )
          .bind(accountId)
          .all(),
      this.policy,
    );
    return {
      id: accountId,
      displayName: row["display_name"],
      telegramDisplayName: row["telegram_display_name"],
      telegramUsername: row["telegram_username"],
      telegramUserId: revealTelegramIdentity ? rawTelegramId : `••••${rawTelegramId.slice(-4)}`,
      sensitiveIdentityRevealed: revealTelegramIdentity,
      status: row["status"],
      locale: row["locale"],
      roles: String(row["roles"] ?? "user").split(","),
      balanceMicrocredits: safeNumber(Number(row["balance_microcredits"] ?? 0)),
      createdAt: row["created_at"],
      lastAuthenticatedAt: row["last_authenticated_at"],
      sessions: sessions.results,
      ledger: ledger.results,
    };
  }

  async hasSensitiveAccess(input: {
    grantId: string;
    actorAccountId: string;
    targetAccountId: string;
    scope: string;
    now: string;
  }): Promise<boolean> {
    const value = await this.scalar(
      `SELECT COUNT(*) AS value FROM admin_sensitive_access_grants
       WHERE id = ?1 AND actor_account_id = ?2 AND target_account_id = ?3 AND scope = ?4
         AND revoked_at IS NULL AND expires_at > ?5`,
      input.grantId,
      input.actorAccountId,
      input.targetAccountId,
      input.scope,
      input.now,
    );
    return value === 1;
  }

  async grantSensitiveAccess(input: {
    id: string;
    actorAccountId: string;
    targetAccountId: string;
    scope: string;
    reasonHash: string;
    expiresAt: string;
    requestId: string;
  }): Promise<void> {
    await runD1Operation(
      () =>
        this.database
          .prepare(
            `INSERT INTO admin_sensitive_access_grants
              (id, actor_account_id, target_account_id, scope, reason_hash, expires_at, request_id)
             VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7)`,
          )
          .bind(
            input.id,
            input.actorAccountId,
            input.targetAccountId,
            input.scope,
            input.reasonHash,
            input.expiresAt,
            input.requestId,
          )
          .run(),
      this.policy,
    );
  }

  async recordAction(input: {
    actorAccountId: string;
    action: string;
    targetType: string;
    targetId?: string;
    reasonHash?: string;
    metadata?: Record<string, unknown>;
    requestId: string;
  }): Promise<void> {
    await runD1Operation(
      () =>
        this.database
          .prepare(
            `INSERT INTO admin_actions
              (id, actor_account_id, action, target_type, target_id, reason_hash, metadata_json, request_id)
             VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8)`,
          )
          .bind(
            crypto.randomUUID(),
            input.actorAccountId,
            input.action,
            input.targetType,
            input.targetId ?? null,
            input.reasonHash ?? null,
            JSON.stringify(input.metadata ?? {}),
            input.requestId,
          )
          .run(),
      this.policy,
    );
  }

  async updateUserStatus(accountId: string, status: string): Promise<void> {
    const result = await runD1Operation(
      () =>
        this.database
          .prepare(
            "UPDATE accounts SET status = ?2, updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now') WHERE id = ?1",
          )
          .bind(accountId, status)
          .run(),
      this.policy,
    );
    if (result.meta.changes !== 1) throw new AppError("NOT_FOUND", "User not found");
  }

  async revokeSession(accountId: string, sessionId: string, reason: string): Promise<void> {
    const result = await runD1Operation(
      () =>
        this.database
          .prepare(
            `UPDATE auth_sessions SET revoked_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now'), revoke_reason = ?3
             WHERE id = ?1 AND account_id = ?2 AND revoked_at IS NULL`,
          )
          .bind(sessionId, accountId, reason.slice(0, 64))
          .run(),
      this.policy,
    );
    if (result.meta.changes !== 1) throw new AppError("NOT_FOUND", "Active session not found");
  }

  async replaceAdminRoles(input: {
    targetAccountId: string;
    roles: readonly string[];
    actorAccountId: string;
  }): Promise<void> {
    const targetOwner = await this.scalar(
      "SELECT COUNT(*) AS value FROM account_roles WHERE account_id = ?1 AND role = 'owner'",
      input.targetAccountId,
    );
    if (targetOwner === 1) throw new AppError("FORBIDDEN", "Owner role is immutable");
    const statements = [
      this.database
        .prepare("DELETE FROM account_roles WHERE account_id = ?1 AND role != 'user'")
        .bind(input.targetAccountId),
      ...input.roles.map((role) =>
        this.database
          .prepare(
            "INSERT INTO account_roles (account_id, role, granted_by_account_id) VALUES (?1, ?2, ?3)",
          )
          .bind(input.targetAccountId, role, input.actorAccountId),
      ),
    ];
    await runD1Operation(() => this.database.batch(statements), this.policy);
  }

  async featureFlags() {
    const result = await runD1Operation(
      () =>
        this.database
          .prepare(
            "SELECT key, enabled, description, config_json, updated_at FROM feature_flags ORDER BY key",
          )
          .all<{
            key: string;
            enabled: number;
            description: string;
            config_json: string;
            updated_at: string;
          }>(),
      this.policy,
    );
    return result.results.map((row) => ({
      key: row.key,
      enabled: row.enabled === 1,
      description: row.description,
      config: JSON.parse(row.config_json) as unknown,
      updatedAt: row.updated_at,
    }));
  }

  async updateFeatureFlag(key: string, enabled: boolean): Promise<void> {
    const result = await runD1Operation(
      () =>
        this.database
          .prepare(
            "UPDATE feature_flags SET enabled = ?2, updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now') WHERE key = ?1",
          )
          .bind(key, enabled ? 1 : 0)
          .run(),
      this.policy,
    );
    if (result.meta.changes !== 1) throw new AppError("NOT_FOUND", "Feature flag not found");
  }

  async setting(key: string): Promise<unknown> {
    const row = await runD1Operation(
      () =>
        this.database
          .prepare("SELECT value_json FROM system_settings WHERE key = ?1")
          .bind(key)
          .first<{ value_json: string }>(),
      this.policy,
    );
    return row === null ? null : (JSON.parse(row.value_json) as unknown);
  }

  async updateSetting(key: string, value: unknown): Promise<void> {
    await runD1Operation(
      () =>
        this.database
          .prepare(
            `INSERT INTO system_settings (key, value_json) VALUES (?1, ?2)
             ON CONFLICT(key) DO UPDATE SET value_json = excluded.value_json,
               updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')`,
          )
          .bind(key, JSON.stringify(value))
          .run(),
      this.policy,
    );
  }

  async securityOverview() {
    const [activeSessions, recentEvents, recentActions, rateLimits] = await Promise.all([
      this.scalar(
        "SELECT COUNT(*) AS value FROM auth_sessions WHERE revoked_at IS NULL AND expires_at > strftime('%Y-%m-%dT%H:%M:%fZ', 'now')",
      ),
      runD1Operation(
        () =>
          this.database
            .prepare(
              "SELECT id, event_type, severity, account_id, request_id, created_at FROM security_events ORDER BY created_at DESC LIMIT 50",
            )
            .all(),
        this.policy,
      ),
      runD1Operation(
        () =>
          this.database
            .prepare(
              "SELECT id, actor_account_id, action, target_type, target_id, request_id, created_at FROM admin_actions ORDER BY created_at DESC LIMIT 50",
            )
            .all(),
        this.policy,
      ),
      this.scalar(
        "SELECT COUNT(*) AS value FROM auth_rate_limits WHERE expires_at > unixepoch('now')",
      ),
    ]);
    return {
      activeSessions,
      activeRateLimitWindows: rateLimits,
      events: recentEvents.results,
      audit: recentActions.results,
      auditAppendOnly: true,
    };
  }

  async supportTickets() {
    const result = await runD1Operation(
      () =>
        this.database
          .prepare(
            `SELECT id, account_id, category, priority, status, subject, assigned_admin_id, created_at, updated_at
             FROM support_tickets ORDER BY
             CASE priority WHEN 'P0' THEN 0 WHEN 'P1' THEN 1 WHEN 'P2' THEN 2 ELSE 3 END,
             created_at ASC LIMIT 100`,
          )
          .all(),
      this.policy,
    );
    return result.results;
  }

  async updateSupportTicket(input: {
    ticketId: string;
    status: string;
    assignedAdminId: string | null;
    actorAccountId: string;
    noteHash: string | null;
  }): Promise<void> {
    const previous = await runD1Operation(
      () =>
        this.database
          .prepare("SELECT status FROM support_tickets WHERE id = ?1")
          .bind(input.ticketId)
          .first<{ status: string }>(),
      this.policy,
    );
    if (previous === null) throw new AppError("NOT_FOUND", "Support ticket not found");
    await runD1Operation(
      () =>
        this.database.batch([
          this.database
            .prepare(
              `UPDATE support_tickets SET status = ?2, assigned_admin_id = ?3,
               updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now') WHERE id = ?1`,
            )
            .bind(input.ticketId, input.status, input.assignedAdminId),
          this.database
            .prepare(
              `INSERT INTO support_ticket_events
               (id, ticket_id, actor_account_id, event_type, from_status, to_status, note_hash)
               VALUES (?1, ?2, ?3, 'status_changed', ?4, ?5, ?6)`,
            )
            .bind(
              crypto.randomUUID(),
              input.ticketId,
              input.actorAccountId,
              previous.status,
              input.status,
              input.noteHash,
            ),
        ]),
      this.policy,
    );
  }

  async notificationStatus() {
    const templates = await this.scalar("SELECT COUNT(*) AS value FROM notification_templates");
    const enabledTemplates = await this.scalar(
      "SELECT COUNT(*) AS value FROM notification_templates WHERE enabled = 1",
    );
    return {
      templates,
      enabledTemplates,
      delivery: "unavailable" as const,
      reason: "Notification delivery adapter is not configured",
      channels: { telegram: false, web: false, miniApp: false },
    };
  }
}
