import { env } from "cloudflare:test";
import { findSystemSetting } from "@yuristim/database";
import { describe, expect, it } from "vitest";

describe("D1 foundation migrations", () => {
  const executionPolicy = () => ({
    timeoutMs: 5_000,
    signal: new AbortController().signal,
  });

  it("creates the expected tables in a fresh database", async () => {
    const tables = await env.DB.prepare(
      "SELECT name FROM sqlite_master WHERE type = 'table' ORDER BY name",
    ).all<{ name: string }>();
    expect(tables.results.map((row) => row.name)).toEqual(
      expect.arrayContaining([
        "audit_events",
        "accounts",
        "account_settings",
        "account_roles",
        "auth_sessions",
        "auth_challenges",
        "auth_replay_nonces",
        "admin_totp_credentials",
        "d1_migrations",
        "feature_flags",
        "idempotency_keys",
        "privacy_requests",
        "security_events",
        "system_settings",
        "financial_wallets",
        "financial_operations",
        "credit_buckets",
        "financial_ledger_entries",
        "credit_reservations",
        "subscription_contracts",
        "pricing_versions",
        "promo_codes",
        "referrals",
        "payment_intents",
        "ai_model_registry",
        "ai_prompt_versions",
        "ai_conversations",
        "ai_messages",
        "ai_runs",
        "ai_memories",
        "ai_usage_events",
        "legal_sources",
        "legal_documents",
        "legal_document_versions",
        "legal_provisions",
        "legal_ingestion_runs",
        "legal_quarantine",
        "lawyer_profiles",
        "lawyer_profile_specializations",
        "lawyer_profile_languages",
        "lawyer_verification_cases",
        "lawyer_verification_documents",
        "lawyer_verification_actions",
        "lawyer_favorites",
        "lawyer_profile_views",
        "lawyer_contact_events",
        "lawyer_reviews",
        "lawyer_review_history",
        "lawyer_review_replies",
        "lawyer_complaints",
        "lawyer_moderation_actions",
        "lawyer_appeals",
        "research_projects",
        "research_plans",
        "research_jobs",
        "research_job_events",
        "research_sources",
        "research_reports",
        "research_report_versions",
        "research_project_folders",
        "research_project_tags",
        "research_source_checks",
        "research_citation_audits",
        "interactive_rule_sets",
        "interactive_rule_versions",
        "interactive_parameters",
        "interactive_parameter_versions",
        "interactive_calculations",
        "interactive_reminders",
        "interactive_admin_actions",
        "bot_update_receipts",
        "bot_chat_states",
        "bot_session_credentials",
        "admin_actions",
        "admin_sensitive_access_grants",
        "support_tickets",
        "support_ticket_events",
        "notification_templates",
      ]),
    );
  });

  it("tracks every applied migration", async () => {
    const rows = await env.DB.prepare("SELECT name FROM d1_migrations ORDER BY id").all<{
      name: string;
    }>();
    expect(rows.results.map((row) => row.name)).toEqual([
      "0001_system_foundation.sql",
      "0002_seed_feature_flags.sql",
      "0003_authentication_account.sql",
      "0004_seed_authentication_flags.sql",
      "0005_financial_core.sql",
      "0006_seed_financial_flags.sql",
      "0007_yuristim_ai.sql",
      "0008_seed_ai_foundation.sql",
      "0009_legal_knowledge_base.sql",
      "0010_seed_verified_legal_sources.sql",
      "0011_lawyer_directory.sql",
      "0012_seed_lawyer_directory.sql",
      "0013_research_engine.sql",
      "0014_seed_research_foundation.sql",
      "0015_research_workspace_hardening.sql",
      "0016_interactive_services.sql",
      "0017_seed_interactive_foundation.sql",
      "0018_telegram_bot.sql",
      "0019_admin_panel.sql",
      "0020_integration_security.sql",
      "0021_private_storage_operations.sql",
      "0022_verified_calendar_2026.sql",
    ]);
  });

  it("enforces zero-credit interactive history and append-only administration", async () => {
    const parameters = await env.DB.prepare(
      "SELECT parameter_code, value_text FROM interactive_parameter_versions WHERE status = 'approved' ORDER BY parameter_code",
    ).all<{ parameter_code: string; value_text: string }>();
    expect(parameters.results).toEqual([
      { parameter_code: "BHM", value_text: "440000" },
      { parameter_code: "MHEKM", value_text: "1360000" },
    ]);
    await env.DB.prepare("INSERT INTO accounts (id, telegram_user_id) VALUES (?1, ?2)")
      .bind("interactive-admin-account", 830000401)
      .run();
    await env.DB.prepare(
      `INSERT INTO interactive_admin_actions (
        id, actor_account_id, action, target_type, target_id, reason_hash, created_at
      ) VALUES ('interactive-action', 'interactive-admin-account', 'emergency_stop',
        'service', 'fine', ?1, ?2)`,
    )
      .bind("a".repeat(64), new Date().toISOString())
      .run();
    await expect(
      env.DB.prepare("DELETE FROM interactive_admin_actions WHERE id = 'interactive-action'").run(),
    ).rejects.toThrow(/append-only/);
    await expect(
      env.DB.prepare(
        `INSERT INTO interactive_calculations (
          id, account_id, service_code, operation, status, input_json, result_json,
          input_hash, idempotency_key, credit_cost, ai_used, effective_at, created_at
        ) VALUES ('invalid-cost', 'interactive-admin-account', 'mortgage', 'test', 'calculated',
          '{}', '{}', ?1, 'interactive-invalid-cost', 1, 0, ?2, ?2)`,
      )
        .bind("b".repeat(64), new Date().toISOString())
        .run(),
    ).rejects.toThrow();
  });

  it("enforces unique Telegram identity and replay keys", async () => {
    await env.DB.prepare("INSERT INTO accounts (id, telegram_user_id) VALUES (?1, ?2)")
      .bind("unique-account-1", 830000001)
      .run();
    await expect(
      env.DB.prepare("INSERT INTO accounts (id, telegram_user_id) VALUES (?1, ?2)")
        .bind("unique-account-2", 830000001)
        .run(),
    ).rejects.toThrow();

    await env.DB.prepare(
      "INSERT INTO auth_replay_nonces (nonce_hash, source, expires_at) VALUES (?1, 'mini_app', ?2)",
    )
      .bind("a".repeat(64), "2099-01-01T00:00:00.000Z")
      .run();
    await expect(
      env.DB.prepare(
        "INSERT INTO auth_replay_nonces (nonce_hash, source, expires_at) VALUES (?1, 'web_oidc', ?2)",
      )
        .bind("a".repeat(64), "2099-01-01T00:00:00.000Z")
        .run(),
    ).rejects.toThrow();
  });

  it("keeps security events append-only", async () => {
    await env.DB.prepare(
      "INSERT INTO security_events (id, event_type, request_id) VALUES (?1, ?2, ?3)",
    )
      .bind("security-append-only", "test_event", "security-request")
      .run();
    await expect(
      env.DB.prepare("DELETE FROM security_events WHERE id = ?1")
        .bind("security-append-only")
        .run(),
    ).rejects.toThrow(/append-only/);
  });

  it("enforces foreign key constraints", async () => {
    await expect(
      env.DB.prepare(
        "INSERT INTO audit_events (id, parent_event_id, actor_type, action, entity_type, request_id) VALUES (?1, ?2, 'system', 'test', 'test', ?3)",
      )
        .bind("event-child", "missing-parent", "request-fk")
        .run(),
    ).rejects.toThrow();
  });

  it("enforces unique constraints", async () => {
    await env.DB.prepare(
      "INSERT INTO idempotency_keys (id, scope, idempotency_key, request_hash, expires_at) VALUES (?1, ?2, ?3, ?4, ?5)",
    )
      .bind("idem-1", "tests", "same-key", "hash-1", "2099-01-01T00:00:00.000Z")
      .run();
    await expect(
      env.DB.prepare(
        "INSERT INTO idempotency_keys (id, scope, idempotency_key, request_hash, expires_at) VALUES (?1, ?2, ?3, ?4, ?5)",
      )
        .bind("idem-2", "tests", "same-key", "hash-2", "2099-01-01T00:00:00.000Z")
        .run(),
    ).rejects.toThrow();
  });

  it("uses prepared statements for untrusted keys", async () => {
    const malicious = "timezone' OR 1=1 --";
    expect(await findSystemSetting(env.DB, malicious, executionPolicy())).toBeNull();
    expect(await findSystemSetting(env.DB, "timezone", executionPolicy())).toBe('"Asia/Tashkent"');
  });

  it("keeps audit events append-only", async () => {
    await env.DB.prepare(
      "INSERT INTO audit_events (id, actor_type, action, entity_type, request_id) VALUES (?1, 'system', 'created', 'test', ?2)",
    )
      .bind("event-append-only", "request-append")
      .run();
    await expect(
      env.DB.prepare("UPDATE audit_events SET action = 'changed' WHERE id = ?1")
        .bind("event-append-only")
        .run(),
    ).rejects.toThrow(/append-only/);
  });

  it("keeps financial ledger entries append-only", async () => {
    await env.DB.prepare("INSERT INTO accounts (id, telegram_user_id) VALUES (?1, ?2)")
      .bind("financial-append-account", 830000099)
      .run();
    await env.DB.prepare(
      "INSERT INTO financial_operations (id, account_id, operation_type, idempotency_scope, idempotency_key, request_hash) VALUES (?1, ?2, 'grant', 'test', 'test-key', ?3)",
    )
      .bind("financial-append-operation", "financial-append-account", "0".repeat(64))
      .run();
    await env.DB.prepare(
      "INSERT INTO credit_buckets (id, account_id, source_type, source_reference, initial_microcredits, available_microcredits) VALUES (?1, ?2, 'admin_bonus', 'test', 10, 10)",
    )
      .bind("financial-append-bucket", "financial-append-account")
      .run();
    await env.DB.prepare(
      "INSERT INTO financial_ledger_entries (id, operation_id, account_id, bucket_id, entry_type, available_delta, description) VALUES (?1, ?2, ?3, ?4, 'grant', 10, 'test grant')",
    )
      .bind(
        "financial-append-entry",
        "financial-append-operation",
        "financial-append-account",
        "financial-append-bucket",
      )
      .run();
    await expect(
      env.DB.prepare("DELETE FROM financial_ledger_entries WHERE id = ?1")
        .bind("financial-append-entry")
        .run(),
    ).rejects.toThrow(/append-only/);
  });

  it("enforces research workspace ownership and source uniqueness", async () => {
    await env.DB.batch([
      env.DB.prepare("INSERT INTO accounts (id, telegram_user_id) VALUES (?1, ?2)").bind(
        "research-owner-a",
        830000301,
      ),
      env.DB.prepare("INSERT INTO accounts (id, telegram_user_id) VALUES (?1, ?2)").bind(
        "research-owner-b",
        830000302,
      ),
    ]);
    await env.DB.prepare(
      `INSERT INTO research_projects (id, account_id, title, locale, created_at, updated_at)
       VALUES ('research-project-a', 'research-owner-a', 'Synthetic', 'uz', ?1, ?1)`,
    )
      .bind(new Date().toISOString())
      .run();
    await expect(
      env.DB.prepare(
        `INSERT INTO research_project_memory (project_id, account_id, content, consent_version, updated_at)
         VALUES ('research-project-a', 'research-owner-b', 'cross-account', 'v1', ?1)`,
      )
        .bind(new Date().toISOString())
        .run(),
    ).rejects.toThrow(/ownership mismatch/);

    await expect(
      env.DB.prepare(
        `INSERT INTO research_notes (id, project_id, account_id, title, content, created_at, updated_at)
         VALUES ('cross-owner-note', 'research-project-a', 'research-owner-b', 'Bad', '', ?1, ?1)`,
      )
        .bind(new Date().toISOString())
        .run(),
    ).rejects.toThrow(/ownership mismatch/);

    await env.DB.prepare(
      "INSERT INTO research_folders (id, account_id, name, created_at) VALUES ('folder-b', 'research-owner-b', 'B', ?1)",
    )
      .bind(new Date().toISOString())
      .run();
    await expect(
      env.DB.prepare(
        `INSERT INTO research_project_folders (project_id, folder_id, account_id, assigned_at)
         VALUES ('research-project-a', 'folder-b', 'research-owner-a', ?1)`,
      )
        .bind(new Date().toISOString())
        .run(),
    ).rejects.toThrow(/ownership mismatch/);

    await env.DB.prepare(
      `INSERT INTO research_sources (
        id, provider, external_id, title, authors_json, doi, official_url, content_scope,
        verification_status, retraction_status, created_at
      ) VALUES ('research-source-a', 'crossref', 'source-a', 'Synthetic', '[]', '10.1000/unique',
        'https://doi.org/10.1000/unique', 'metadata', 'pending', 'not_checked', ?1)`,
    )
      .bind(new Date().toISOString())
      .run();
    await expect(
      env.DB.prepare(
        `INSERT INTO research_sources (
          id, provider, external_id, title, authors_json, doi, official_url, content_scope,
          verification_status, retraction_status, created_at
        ) VALUES ('research-source-b', 'openalex', 'source-b', 'Duplicate DOI', '[]', '10.1000/unique',
          'https://doi.org/10.1000/unique', 'metadata', 'pending', 'not_checked', ?1)`,
      )
        .bind(new Date().toISOString())
        .run(),
    ).rejects.toThrow();
  });
});
