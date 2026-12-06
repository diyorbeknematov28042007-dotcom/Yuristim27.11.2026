import type {
  InteractiveServiceCode,
  LegalBasis,
  ParameterSnapshot,
  RuleSnapshot,
  CalendarSnapshot,
} from "@yuristim/interactive";
import { AppError } from "@yuristim/errors";
import { runD1Operation, type D1ExecutionPolicy } from "./execution";

type RuleRow = {
  code: string;
  service_code: InteractiveServiceCode;
  state: "available" | "partial" | "blocked" | "emergency_disabled";
  version: number | null;
  formula_json: string | null;
  legal_basis_json: string | null;
  effective_from: string | null;
  effective_to: string | null;
  verified_at: string | null;
};

type ParameterRow = {
  code: string;
  value_text: string;
  unit: string;
  effective_from: string;
  effective_to: string | null;
  official_url: string;
  verified_at: string;
};

const parseObject = (value: string): Record<string, unknown> => {
  const parsed: unknown = JSON.parse(value);
  if (typeof parsed !== "object" || parsed === null || Array.isArray(parsed)) {
    throw new AppError("SERVICE_UNAVAILABLE", "Interactive rule payload is invalid");
  }
  return parsed as Record<string, unknown>;
};

const parseBasis = (value: string): LegalBasis[] => {
  const parsed: unknown = JSON.parse(value);
  if (!Array.isArray(parsed)) {
    throw new AppError("SERVICE_UNAVAILABLE", "Interactive legal basis is invalid");
  }
  return parsed as LegalBasis[];
};

export class D1InteractiveRepository {
  constructor(
    private readonly database: D1Database,
    private readonly policy: D1ExecutionPolicy,
  ) {}

  async services(locale: "uz" | "ru" | "en" = "uz"): Promise<
    Array<{
      code: InteractiveServiceCode;
      title: string;
      state: string;
      approvedRules: number;
      totalRules: number;
    }>
  > {
    const titleColumn = locale === "ru" ? "title_ru" : locale === "en" ? "title_en" : "title_uz";
    const result = await runD1Operation(
      () =>
        this.database
          .prepare(
            `SELECT service_code AS code, MIN(${titleColumn}) AS title,
              CASE
                WHEN SUM(CASE WHEN state = 'emergency_disabled' THEN 1 ELSE 0 END) > 0 THEN 'emergency_disabled'
                WHEN SUM(CASE WHEN state IN ('available', 'partial') AND current_version IS NOT NULL THEN 1 ELSE 0 END) > 0 THEN 'partial'
                ELSE 'blocked'
              END AS state,
              SUM(CASE WHEN current_version IS NOT NULL THEN 1 ELSE 0 END) AS approvedRules,
              COUNT(*) AS totalRules
             FROM interactive_rule_sets GROUP BY service_code ORDER BY service_code`,
          )
          .all<{
            code: InteractiveServiceCode;
            title: string;
            state: string;
            approvedRules: number;
            totalRules: number;
          }>(),
      this.policy,
    );
    return result.results;
  }

  async activeRule(
    code: string,
    serviceCode: InteractiveServiceCode,
    asOf: string,
  ): Promise<RuleSnapshot | null> {
    const row = await runD1Operation(
      () =>
        this.database
          .prepare(
            `SELECT s.code, s.service_code, s.state, v.version, v.formula_json,
                    v.legal_basis_json, v.effective_from, v.effective_to, v.verified_at
             FROM interactive_rule_sets s
             JOIN interactive_rule_versions v
               ON v.rule_code = s.code AND v.status IN ('approved', 'superseded')
             WHERE s.code = ?1
               AND s.service_code = ?2
               AND s.state IN ('available', 'partial')
               AND julianday(v.effective_from) <= julianday(?3)
               AND (v.effective_to IS NULL OR julianday(v.effective_to) > julianday(?3))
             ORDER BY CASE v.status WHEN 'approved' THEN 0 ELSE 1 END,
                      julianday(v.effective_from) DESC, v.version DESC
             LIMIT 1`,
          )
          .bind(code, serviceCode, asOf)
          .first<RuleRow>(),
      this.policy,
    );
    if (
      row === null ||
      row.version === null ||
      row.formula_json === null ||
      row.legal_basis_json === null ||
      row.effective_from === null ||
      row.verified_at === null
    ) {
      return null;
    }
    return {
      code: row.code,
      version: row.version,
      formula: parseObject(row.formula_json),
      effectiveFrom: row.effective_from,
      effectiveTo: row.effective_to,
      verifiedAt: row.verified_at,
      legalBasis: parseBasis(row.legal_basis_json),
    };
  }

  async parameter(code: string, asOf: string): Promise<ParameterSnapshot | null> {
    const row = await runD1Operation(
      () =>
        this.database
          .prepare(
            `SELECT p.code, v.value_text, p.unit, v.effective_from, v.effective_to,
                    v.official_url, v.verified_at
             FROM interactive_parameters p
             JOIN interactive_parameter_versions v
               ON v.parameter_code = p.code AND v.status IN ('approved', 'superseded')
             WHERE p.code = ?1 AND julianday(v.effective_from) <= julianday(?2)
               AND (v.effective_to IS NULL OR julianday(v.effective_to) > julianday(?2))
             ORDER BY CASE v.status WHEN 'approved' THEN 0 ELSE 1 END,
                      julianday(v.effective_from) DESC, v.version DESC
             LIMIT 1`,
          )
          .bind(code, asOf)
          .first<ParameterRow>(),
      this.policy,
    );
    return row === null
      ? null
      : {
          code: row.code,
          value: row.value_text,
          unit: row.unit,
          effectiveFrom: row.effective_from,
          effectiveTo: row.effective_to,
          officialUrl: row.official_url,
          verifiedAt: row.verified_at,
        };
  }

  async parameters(asOf: string, locale: "uz" | "ru" | "en" = "uz"): Promise<ParameterSnapshot[]> {
    const titleColumn = locale === "ru" ? "title_ru" : locale === "en" ? "title_en" : "title_uz";
    const result = await runD1Operation(
      () =>
        this.database
          .prepare(
            `SELECT code, title, value_text, unit, effective_from, effective_to,
                    official_url, verified_at
             FROM (
               SELECT p.code, p.${titleColumn} AS title, v.value_text, p.unit,
                      v.effective_from, v.effective_to, v.official_url, v.verified_at,
                      ROW_NUMBER() OVER (
                        PARTITION BY p.code
                        ORDER BY CASE v.status WHEN 'approved' THEN 0 ELSE 1 END,
                                 julianday(v.effective_from) DESC, v.version DESC
                      ) AS priority
               FROM interactive_parameters p
               JOIN interactive_parameter_versions v
                 ON v.parameter_code = p.code AND v.status IN ('approved', 'superseded')
               WHERE julianday(v.effective_from) <= julianday(?1)
                 AND (v.effective_to IS NULL OR julianday(v.effective_to) > julianday(?1))
             ) WHERE priority = 1 ORDER BY code`,
          )
          .bind(asOf)
          .all<ParameterRow & { title: string }>(),
      this.policy,
    );
    return result.results.map((row) => ({
      code: row.code,
      title: row.title,
      value: row.value_text,
      unit: row.unit,
      effectiveFrom: row.effective_from,
      effectiveTo: row.effective_to,
      officialUrl: row.official_url,
      verifiedAt: row.verified_at,
    }));
  }

  async calendar(start: string, workweek: 5 | 6): Promise<CalendarSnapshot | string[]> {
    const row = await this.database
      .prepare(
        "SELECT * FROM interactive_calendar_versions WHERE workweek=?1 AND valid_from<=?2 AND valid_to>=?2 ORDER BY verified_at DESC LIMIT 1",
      )
      .bind(workweek, start.slice(0, 10))
      .first<{
        id: string;
        workweek: 5 | 6;
        valid_from: string;
        valid_to: string;
        sources_json: string;
      }>();
    if (!row) return this.holidays(start, "9999-12-31");
    const days = await this.database
      .prepare("SELECT date,working FROM interactive_calendar_days WHERE calendar_id=?1")
      .bind(row.id)
      .all<{ date: string; working: number }>();
    return {
      id: row.id,
      workweek: row.workweek,
      validFrom: row.valid_from,
      validTo: row.valid_to,
      sources: JSON.parse(row.sources_json) as string[],
      overrides: Object.fromEntries(days.results.map((d) => [d.date, Boolean(d.working)])),
    };
  }

  async holidays(from: string, to: string): Promise<string[]> {
    const result = await runD1Operation(
      () =>
        this.database
          .prepare(
            `SELECT date FROM interactive_holidays
             WHERE status = 'approved' AND date BETWEEN ?1 AND ?2 ORDER BY date`,
          )
          .bind(from.slice(0, 10), to.slice(0, 10))
          .all<{ date: string }>(),
      this.policy,
    );
    return result.results.map((row) => row.date);
  }

  async calculationByIdempotency(
    accountId: string,
    idempotencyKey: string,
  ): Promise<{ inputHash: string; result: unknown } | null> {
    const row = await runD1Operation(
      () =>
        this.database
          .prepare(
            `SELECT input_hash, result_json FROM interactive_calculations
             WHERE account_id = ?1 AND idempotency_key = ?2`,
          )
          .bind(accountId, idempotencyKey)
          .first<{ input_hash: string; result_json: string }>(),
      this.policy,
    );
    return row === null ? null : { inputHash: row.input_hash, result: JSON.parse(row.result_json) };
  }

  async recordCalculation(input: {
    id: string;
    accountId: string;
    serviceCode: InteractiveServiceCode;
    operation: string;
    status: string;
    ruleCode: string | null;
    ruleVersion: number | null;
    inputJson: string;
    resultJson: string;
    inputHash: string;
    idempotencyKey: string;
    effectiveAt: string;
    createdAt: string;
  }): Promise<void> {
    await runD1Operation(
      () =>
        this.database
          .prepare(
            `INSERT INTO interactive_calculations (
              id, account_id, service_code, operation, status, rule_code, rule_version,
              input_json, result_json, input_hash, idempotency_key, effective_at, created_at
            ) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11, ?12, ?13)`,
          )
          .bind(
            input.id,
            input.accountId,
            input.serviceCode,
            input.operation,
            input.status,
            input.ruleCode,
            input.ruleVersion,
            input.inputJson,
            input.resultJson,
            input.inputHash,
            input.idempotencyKey,
            input.effectiveAt,
            input.createdAt,
          )
          .run(),
      this.policy,
    );
  }

  async history(accountId: string, limit: number): Promise<unknown[]> {
    const result = await runD1Operation(
      () =>
        this.database
          .prepare(
            `SELECT id, service_code, operation, status, result_json, effective_at, created_at
             FROM interactive_calculations WHERE account_id = ?1
             ORDER BY created_at DESC LIMIT ?2`,
          )
          .bind(accountId, limit)
          .all<{
            id: string;
            service_code: string;
            operation: string;
            status: string;
            result_json: string;
            effective_at: string;
            created_at: string;
          }>(),
      this.policy,
    );
    return result.results.map((row) => {
      const parsedResult: unknown = JSON.parse(row.result_json);
      return {
        id: row.id,
        service: row.service_code,
        operation: row.operation,
        status: row.status,
        result: parsedResult,
        effectiveAt: row.effective_at,
        createdAt: row.created_at,
      };
    });
  }

  async reminders(accountId: string): Promise<unknown[]> {
    const result = await runD1Operation(
      () =>
        this.database
          .prepare(
            `SELECT id, calculation_id, title, remind_at, timezone, offsets_json, status, created_at
             FROM interactive_reminders WHERE account_id = ?1 ORDER BY remind_at`,
          )
          .bind(accountId)
          .all(),
      this.policy,
    );
    return result.results;
  }

  async createReminder(input: {
    id: string;
    accountId: string;
    calculationId: string | null;
    title: string;
    remindAt: string;
    offsetsJson: string;
    createdAt: string;
  }): Promise<void> {
    await runD1Operation(
      () =>
        this.database
          .prepare(
            `INSERT INTO interactive_reminders (
              id, account_id, calculation_id, title, remind_at, timezone,
              offsets_json, status, created_at
            ) VALUES (?1, ?2, ?3, ?4, ?5, 'Asia/Tashkent', ?6, 'blocked_notification', ?7)`,
          )
          .bind(
            input.id,
            input.accountId,
            input.calculationId,
            input.title,
            input.remindAt,
            input.offsetsJson,
            input.createdAt,
          )
          .run(),
      this.policy,
    );
  }

  async cancelReminder(accountId: string, id: string): Promise<boolean> {
    const result = await runD1Operation(
      () =>
        this.database
          .prepare(
            `UPDATE interactive_reminders SET status = 'cancelled'
             WHERE id = ?1 AND account_id = ?2 AND status IN ('scheduled', 'blocked_notification')`,
          )
          .bind(id, accountId)
          .run(),
      this.policy,
    );
    return result.meta.changes === 1;
  }

  async adminRules(): Promise<unknown[]> {
    const result = await runD1Operation(
      () =>
        this.database
          .prepare(
            `SELECT s.code, s.service_code, s.state, s.current_version, v.version,
                    v.status, v.effective_from, v.effective_to, v.verified_at
             FROM interactive_rule_sets s
             LEFT JOIN interactive_rule_versions v ON v.rule_code = s.code
             ORDER BY s.code, v.version DESC`,
          )
          .all(),
      this.policy,
    );
    return result.results;
  }

  async adminParameters(): Promise<unknown[]> {
    const result = await runD1Operation(
      () =>
        this.database
          .prepare(
            `SELECT p.code, p.unit, p.current_version, v.version, v.value_text,
                    v.status, v.effective_from, v.effective_to, v.official_url, v.verified_at
             FROM interactive_parameters p
             LEFT JOIN interactive_parameter_versions v ON v.parameter_code = p.code
             ORDER BY p.code, v.version DESC`,
          )
          .all(),
      this.policy,
    );
    return result.results;
  }

  async createRuleDraft(input: {
    id: string;
    code: string;
    formulaJson: string;
    legalBasisJson: string;
    effectiveFrom: string;
    effectiveTo: string | null;
    actorAccountId: string;
    reasonHash: string;
    now: string;
  }): Promise<number> {
    const latest = await runD1Operation(
      () =>
        this.database
          .prepare(
            "SELECT COALESCE(MAX(version), 0) AS version FROM interactive_rule_versions WHERE rule_code = ?1",
          )
          .bind(input.code)
          .first<{ version: number }>(),
      this.policy,
    );
    if (latest === null) throw new AppError("NOT_FOUND", "Interactive rule not found");
    const version = latest.version + 1;
    await runD1Operation(
      () =>
        this.database.batch([
          this.database
            .prepare(
              `INSERT INTO interactive_rule_versions (
                id, rule_code, version, status, formula_json, legal_basis_json,
                effective_from, effective_to, created_at
              ) VALUES (?1, ?2, ?3, 'draft', ?4, ?5, ?6, ?7, ?8)`,
            )
            .bind(
              input.id,
              input.code,
              version,
              input.formulaJson,
              input.legalBasisJson,
              input.effectiveFrom,
              input.effectiveTo,
              input.now,
            ),
          this.database
            .prepare(
              `INSERT INTO interactive_admin_actions (
                id, actor_account_id, action, target_type, target_id, reason_hash, metadata_json, created_at
              ) VALUES (?1, ?2, 'rule_draft', 'rule', ?3, ?4, ?5, ?6)`,
            )
            .bind(
              crypto.randomUUID(),
              input.actorAccountId,
              `${input.code}:${version}`,
              input.reasonHash,
              JSON.stringify({ version }),
              input.now,
            ),
        ]),
      this.policy,
    );
    return version;
  }

  async approveRule(input: {
    code: string;
    version: number;
    actorAccountId: string;
    reasonHash: string;
    rollback: boolean;
    now: string;
  }): Promise<void> {
    const candidate = await runD1Operation(
      () =>
        this.database
          .prepare(
            `SELECT id, status FROM interactive_rule_versions
             WHERE rule_code = ?1 AND version = ?2`,
          )
          .bind(input.code, input.version)
          .first<{ id: string; status: string }>(),
      this.policy,
    );
    if (candidate === null || !["draft", "superseded", "approved"].includes(candidate.status)) {
      throw new AppError("NOT_FOUND", "Interactive rule version not found");
    }
    await runD1Operation(
      () =>
        this.database.batch([
          this.database
            .prepare(
              `UPDATE interactive_rule_versions SET status = 'superseded'
               WHERE rule_code = ?1 AND status = 'approved' AND version <> ?2`,
            )
            .bind(input.code, input.version),
          this.database
            .prepare(
              `UPDATE interactive_rule_versions
               SET status = 'approved', verified_at = ?3, approved_by_account_id = ?4,
                   approval_reason_hash = ?5
               WHERE rule_code = ?1 AND version = ?2`,
            )
            .bind(input.code, input.version, input.now, input.actorAccountId, input.reasonHash),
          this.database
            .prepare(
              `UPDATE interactive_rule_sets SET current_version = ?2,
                 state = CASE WHEN state = 'blocked' THEN 'partial' ELSE state END,
                 updated_at = ?3 WHERE code = ?1`,
            )
            .bind(input.code, input.version, input.now),
          this.database
            .prepare(
              `INSERT INTO interactive_admin_actions (
                id, actor_account_id, action, target_type, target_id, reason_hash, metadata_json, created_at
              ) VALUES (?1, ?2, ?3, 'rule', ?4, ?5, ?6, ?7)`,
            )
            .bind(
              crypto.randomUUID(),
              input.actorAccountId,
              input.rollback ? "rule_rollback" : "rule_approve",
              `${input.code}:${input.version}`,
              input.reasonHash,
              JSON.stringify({ version: input.version }),
              input.now,
            ),
        ]),
      this.policy,
    );
  }

  async createParameterDraft(input: {
    id: string;
    code: string;
    value: string;
    officialUrl: string;
    effectiveFrom: string;
    effectiveTo: string | null;
    actorAccountId: string;
    reasonHash: string;
    now: string;
  }): Promise<number> {
    const latest = await runD1Operation(
      () =>
        this.database
          .prepare(
            "SELECT COALESCE(MAX(version), 0) AS version FROM interactive_parameter_versions WHERE parameter_code = ?1",
          )
          .bind(input.code)
          .first<{ version: number }>(),
      this.policy,
    );
    if (latest === null) throw new AppError("NOT_FOUND", "Interactive parameter not found");
    const version = latest.version + 1;
    await runD1Operation(
      () =>
        this.database.batch([
          this.database
            .prepare(
              `INSERT INTO interactive_parameter_versions (
                id, parameter_code, version, value_text, effective_from, effective_to,
                status, official_url, created_at
              ) VALUES (?1, ?2, ?3, ?4, ?5, ?6, 'draft', ?7, ?8)`,
            )
            .bind(
              input.id,
              input.code,
              version,
              input.value,
              input.effectiveFrom,
              input.effectiveTo,
              input.officialUrl,
              input.now,
            ),
          this.database
            .prepare(
              `INSERT INTO interactive_admin_actions (
                id, actor_account_id, action, target_type, target_id, reason_hash, metadata_json, created_at
              ) VALUES (?1, ?2, 'parameter_draft', 'parameter', ?3, ?4, ?5, ?6)`,
            )
            .bind(
              crypto.randomUUID(),
              input.actorAccountId,
              `${input.code}:${version}`,
              input.reasonHash,
              JSON.stringify({ version }),
              input.now,
            ),
        ]),
      this.policy,
    );
    return version;
  }

  async approveParameter(input: {
    code: string;
    version: number;
    actorAccountId: string;
    reasonHash: string;
    rollback: boolean;
    now: string;
  }): Promise<void> {
    const candidate = await runD1Operation(
      () =>
        this.database
          .prepare(
            `SELECT id, status FROM interactive_parameter_versions
             WHERE parameter_code = ?1 AND version = ?2`,
          )
          .bind(input.code, input.version)
          .first<{ id: string; status: string }>(),
      this.policy,
    );
    if (candidate === null || !["draft", "superseded", "approved"].includes(candidate.status)) {
      throw new AppError("NOT_FOUND", "Interactive parameter version not found");
    }
    await runD1Operation(
      () =>
        this.database.batch([
          this.database
            .prepare(
              `UPDATE interactive_parameter_versions SET status = 'superseded'
               WHERE parameter_code = ?1 AND status = 'approved' AND version <> ?2`,
            )
            .bind(input.code, input.version),
          this.database
            .prepare(
              `UPDATE interactive_parameter_versions
               SET status = 'approved', verified_at = ?3, approved_by_account_id = ?4
               WHERE parameter_code = ?1 AND version = ?2`,
            )
            .bind(input.code, input.version, input.now, input.actorAccountId),
          this.database
            .prepare(
              `UPDATE interactive_parameters SET current_version = ?2, updated_at = ?3
               WHERE code = ?1`,
            )
            .bind(input.code, input.version, input.now),
          this.database
            .prepare(
              `INSERT INTO interactive_admin_actions (
                id, actor_account_id, action, target_type, target_id, reason_hash, metadata_json, created_at
              ) VALUES (?1, ?2, 'parameter_approve', 'parameter', ?3, ?4, ?5, ?6)`,
            )
            .bind(
              crypto.randomUUID(),
              input.actorAccountId,
              `${input.code}:${input.version}`,
              input.reasonHash,
              JSON.stringify({ version: input.version, rollback: input.rollback }),
              input.now,
            ),
        ]),
      this.policy,
    );
  }

  async setServiceEmergencyState(input: {
    serviceCode: InteractiveServiceCode;
    disabled: boolean;
    actorAccountId: string;
    reasonHash: string;
    now: string;
  }): Promise<number> {
    const update = await runD1Operation(
      () =>
        this.database
          .prepare(
            `UPDATE interactive_rule_sets
             SET state = CASE
               WHEN ?2 = 1 THEN 'emergency_disabled'
               WHEN current_version IS NULL THEN 'blocked'
               ELSE 'partial'
             END, updated_at = ?3
             WHERE service_code = ?1`,
          )
          .bind(input.serviceCode, input.disabled ? 1 : 0, input.now)
          .run(),
      this.policy,
    );
    await runD1Operation(
      () =>
        this.database
          .prepare(
            `INSERT INTO interactive_admin_actions (
              id, actor_account_id, action, target_type, target_id, reason_hash, metadata_json, created_at
            ) VALUES (?1, ?2, ?3, 'service', ?4, ?5, '{}', ?6)`,
          )
          .bind(
            crypto.randomUUID(),
            input.actorAccountId,
            input.disabled ? "emergency_stop" : "emergency_resume",
            input.serviceCode,
            input.reasonHash,
            input.now,
          )
          .run(),
      this.policy,
    );
    return update.meta.changes;
  }
}
