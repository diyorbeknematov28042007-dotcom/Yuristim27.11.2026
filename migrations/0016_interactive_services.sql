PRAGMA foreign_keys = ON;

CREATE TABLE interactive_rule_sets (
  code TEXT PRIMARY KEY NOT NULL CHECK (length(code) BETWEEN 3 AND 96),
  service_code TEXT NOT NULL CHECK (service_code IN ('alimony', 'state_duty', 'labor', 'deadline', 'inheritance', 'fine', 'jurisdiction', 'mortgage')),
  title_uz TEXT NOT NULL CHECK (length(title_uz) BETWEEN 3 AND 300),
  title_ru TEXT NOT NULL CHECK (length(title_ru) BETWEEN 3 AND 300),
  title_en TEXT NOT NULL CHECK (length(title_en) BETWEEN 3 AND 300),
  state TEXT NOT NULL DEFAULT 'blocked' CHECK (state IN ('available', 'partial', 'blocked', 'emergency_disabled')),
  current_version INTEGER,
  updated_at TEXT NOT NULL
) STRICT;
CREATE INDEX idx_interactive_rule_sets_service ON interactive_rule_sets(service_code, state);

CREATE TABLE interactive_rule_versions (
  id TEXT PRIMARY KEY NOT NULL,
  rule_code TEXT NOT NULL,
  version INTEGER NOT NULL CHECK (version > 0),
  status TEXT NOT NULL CHECK (status IN ('draft', 'approved', 'superseded', 'rejected')),
  formula_json TEXT NOT NULL CHECK (json_valid(formula_json) AND json_type(formula_json) = 'object'),
  legal_basis_json TEXT NOT NULL CHECK (json_valid(legal_basis_json) AND json_type(legal_basis_json) = 'array'),
  effective_from TEXT NOT NULL,
  effective_to TEXT,
  verified_at TEXT,
  approved_by_account_id TEXT,
  approval_reason_hash TEXT,
  created_at TEXT NOT NULL,
  UNIQUE (rule_code, version),
  FOREIGN KEY (rule_code) REFERENCES interactive_rule_sets(code) ON DELETE RESTRICT,
  FOREIGN KEY (approved_by_account_id) REFERENCES accounts(id) ON DELETE SET NULL,
  CHECK (effective_to IS NULL OR effective_to > effective_from),
  CHECK ((status = 'approved' AND verified_at IS NOT NULL) OR status <> 'approved')
) STRICT;
CREATE INDEX idx_interactive_rule_versions_effective ON interactive_rule_versions(rule_code, status, effective_from, effective_to);

CREATE TABLE interactive_parameters (
  code TEXT PRIMARY KEY NOT NULL CHECK (length(code) BETWEEN 2 AND 64),
  title_uz TEXT NOT NULL,
  title_ru TEXT NOT NULL,
  title_en TEXT NOT NULL,
  unit TEXT NOT NULL CHECK (unit IN ('UZS', 'milli', 'days', 'hours', 'boolean')),
  current_version INTEGER,
  updated_at TEXT NOT NULL
) STRICT;

CREATE TABLE interactive_parameter_versions (
  id TEXT PRIMARY KEY NOT NULL,
  parameter_code TEXT NOT NULL,
  version INTEGER NOT NULL CHECK (version > 0),
  value_text TEXT NOT NULL CHECK (length(value_text) BETWEEN 1 AND 128),
  effective_from TEXT NOT NULL,
  effective_to TEXT,
  status TEXT NOT NULL CHECK (status IN ('draft', 'approved', 'superseded', 'rejected')),
  official_url TEXT NOT NULL CHECK (official_url LIKE 'https://lex.uz/%'),
  verified_at TEXT,
  approved_by_account_id TEXT,
  created_at TEXT NOT NULL,
  UNIQUE (parameter_code, version),
  FOREIGN KEY (parameter_code) REFERENCES interactive_parameters(code) ON DELETE RESTRICT,
  FOREIGN KEY (approved_by_account_id) REFERENCES accounts(id) ON DELETE SET NULL,
  CHECK (effective_to IS NULL OR effective_to > effective_from),
  CHECK ((status = 'approved' AND verified_at IS NOT NULL) OR status <> 'approved')
) STRICT;
CREATE INDEX idx_interactive_parameter_versions_effective ON interactive_parameter_versions(parameter_code, status, effective_from, effective_to);

CREATE TABLE interactive_holidays (
  date TEXT PRIMARY KEY NOT NULL CHECK (date GLOB '????-??-??'),
  name_uz TEXT NOT NULL,
  name_ru TEXT NOT NULL,
  name_en TEXT NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('approved', 'superseded')),
  official_url TEXT NOT NULL CHECK (official_url LIKE 'https://lex.uz/%'),
  verified_at TEXT NOT NULL
) STRICT;

CREATE TABLE interactive_courts (
  id TEXT PRIMARY KEY NOT NULL,
  court_type TEXT NOT NULL CHECK (court_type IN ('civil', 'economic', 'administrative', 'criminal', 'supreme')),
  name_uz TEXT NOT NULL,
  name_ru TEXT NOT NULL,
  name_en TEXT NOT NULL,
  region_code TEXT NOT NULL,
  official_url TEXT NOT NULL CHECK (official_url LIKE 'https://%'),
  verification_status TEXT NOT NULL CHECK (verification_status IN ('pending', 'verified', 'retired')),
  verified_at TEXT
) STRICT;
CREATE INDEX idx_interactive_courts_lookup ON interactive_courts(court_type, region_code, verification_status);

CREATE TABLE interactive_calculations (
  id TEXT PRIMARY KEY NOT NULL,
  account_id TEXT NOT NULL,
  service_code TEXT NOT NULL CHECK (service_code IN ('alimony', 'state_duty', 'labor', 'deadline', 'inheritance', 'fine', 'jurisdiction', 'mortgage')),
  operation TEXT NOT NULL CHECK (length(operation) BETWEEN 1 AND 64),
  status TEXT NOT NULL CHECK (status IN ('calculated', 'blocked', 'requires_professional_review')),
  rule_code TEXT,
  rule_version INTEGER,
  input_json TEXT NOT NULL CHECK (json_valid(input_json) AND length(input_json) <= 200000),
  result_json TEXT NOT NULL CHECK (json_valid(result_json) AND length(result_json) <= 1000000),
  input_hash TEXT NOT NULL CHECK (length(input_hash) = 64),
  idempotency_key TEXT NOT NULL CHECK (length(idempotency_key) BETWEEN 8 AND 128),
  credit_cost INTEGER NOT NULL DEFAULT 0 CHECK (credit_cost = 0),
  ai_used INTEGER NOT NULL DEFAULT 0 CHECK (ai_used = 0),
  effective_at TEXT NOT NULL,
  created_at TEXT NOT NULL,
  UNIQUE (account_id, idempotency_key),
  FOREIGN KEY (account_id) REFERENCES accounts(id) ON DELETE RESTRICT,
  FOREIGN KEY (rule_code) REFERENCES interactive_rule_sets(code) ON DELETE RESTRICT
) STRICT;
CREATE INDEX idx_interactive_calculations_owner ON interactive_calculations(account_id, created_at DESC);

CREATE TABLE interactive_reminders (
  id TEXT PRIMARY KEY NOT NULL,
  account_id TEXT NOT NULL,
  calculation_id TEXT,
  title TEXT NOT NULL CHECK (length(title) BETWEEN 1 AND 200),
  remind_at TEXT NOT NULL,
  timezone TEXT NOT NULL CHECK (timezone = 'Asia/Tashkent'),
  offsets_json TEXT NOT NULL CHECK (json_valid(offsets_json) AND json_type(offsets_json) = 'array'),
  status TEXT NOT NULL CHECK (status IN ('scheduled', 'cancelled', 'completed', 'blocked_notification')),
  created_at TEXT NOT NULL,
  FOREIGN KEY (account_id) REFERENCES accounts(id) ON DELETE CASCADE,
  FOREIGN KEY (calculation_id) REFERENCES interactive_calculations(id) ON DELETE SET NULL
) STRICT;
CREATE INDEX idx_interactive_reminders_due ON interactive_reminders(account_id, status, remind_at);

CREATE TABLE interactive_admin_actions (
  id TEXT PRIMARY KEY NOT NULL,
  actor_account_id TEXT NOT NULL,
  action TEXT NOT NULL CHECK (action IN ('rule_draft', 'rule_approve', 'rule_reject', 'rule_rollback', 'parameter_draft', 'parameter_approve', 'emergency_stop', 'emergency_resume')),
  target_type TEXT NOT NULL CHECK (target_type IN ('rule', 'parameter', 'service')),
  target_id TEXT NOT NULL,
  reason_hash TEXT NOT NULL CHECK (length(reason_hash) = 64),
  metadata_json TEXT NOT NULL DEFAULT '{}' CHECK (json_valid(metadata_json)),
  created_at TEXT NOT NULL,
  FOREIGN KEY (actor_account_id) REFERENCES accounts(id) ON DELETE RESTRICT
) STRICT;
CREATE TRIGGER interactive_admin_actions_no_update BEFORE UPDATE ON interactive_admin_actions
BEGIN SELECT RAISE(ABORT, 'interactive admin actions are append-only'); END;
CREATE TRIGGER interactive_admin_actions_no_delete BEFORE DELETE ON interactive_admin_actions
BEGIN SELECT RAISE(ABORT, 'interactive admin actions are append-only'); END;

CREATE TRIGGER interactive_rule_current_version_guard
BEFORE UPDATE OF current_version ON interactive_rule_sets
WHEN NEW.current_version IS NOT NULL AND NOT EXISTS (
  SELECT 1 FROM interactive_rule_versions v
  WHERE v.rule_code = NEW.code AND v.version = NEW.current_version AND v.status = 'approved'
)
BEGIN SELECT RAISE(ABORT, 'current interactive rule version must be approved'); END;

CREATE TRIGGER interactive_parameter_current_version_guard
BEFORE UPDATE OF current_version ON interactive_parameters
WHEN NEW.current_version IS NOT NULL AND NOT EXISTS (
  SELECT 1 FROM interactive_parameter_versions v
  WHERE v.parameter_code = NEW.code AND v.version = NEW.current_version AND v.status = 'approved'
)
BEGIN SELECT RAISE(ABORT, 'current interactive parameter version must be approved'); END;

