PRAGMA foreign_keys = ON;

CREATE TABLE research_source_registry (
  code TEXT PRIMARY KEY NOT NULL,
  kind TEXT NOT NULL CHECK (kind IN ('academic', 'legal', 'internet')),
  base_url TEXT NOT NULL CHECK (base_url LIKE 'https://%'),
  enabled INTEGER NOT NULL DEFAULT 1 CHECK (enabled IN (0, 1)),
  verification_level TEXT NOT NULL CHECK (verification_level IN ('metadata', 'official', 'curated')),
  terms_note TEXT NOT NULL CHECK (length(terms_note) BETWEEN 1 AND 1000),
  updated_at TEXT NOT NULL
) STRICT;

CREATE TABLE research_model_registry (
  id TEXT PRIMARY KEY NOT NULL,
  provider TEXT NOT NULL CHECK (provider = 'openai'),
  model_id TEXT NOT NULL UNIQUE CHECK (length(model_id) BETWEEN 1 AND 128),
  display_name TEXT NOT NULL CHECK (display_name = 'Research'),
  reasoning_effort TEXT NOT NULL CHECK (reasoning_effort IN ('high', 'max')),
  status TEXT NOT NULL CHECK (status IN ('disabled', 'active', 'emergency_disabled')),
  pricing_key TEXT NOT NULL CHECK (length(pricing_key) BETWEEN 1 AND 96),
  updated_by_account_id TEXT,
  updated_at TEXT NOT NULL,
  FOREIGN KEY (updated_by_account_id) REFERENCES accounts(id) ON DELETE SET NULL
) STRICT;
CREATE UNIQUE INDEX idx_research_one_active_model ON research_model_registry(status) WHERE status = 'active';

CREATE TABLE research_projects (
  id TEXT PRIMARY KEY NOT NULL,
  account_id TEXT NOT NULL,
  title TEXT NOT NULL CHECK (length(title) BETWEEN 1 AND 200),
  description TEXT NOT NULL DEFAULT '' CHECK (length(description) <= 4000),
  locale TEXT NOT NULL CHECK (locale IN ('uz', 'ru', 'en')),
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'archived', 'deleted')),
  storage_state TEXT NOT NULL DEFAULT 'active' CHECK (storage_state IN ('active', 'read_only', 'archive', 'files_expired')),
  subscription_grace_until TEXT,
  file_cleanup_due_at TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  deleted_at TEXT,
  FOREIGN KEY (account_id) REFERENCES accounts(id) ON DELETE RESTRICT
) STRICT;
CREATE INDEX idx_research_projects_owner ON research_projects(account_id, status, updated_at DESC);

CREATE TABLE research_project_memory (
  project_id TEXT PRIMARY KEY NOT NULL,
  account_id TEXT NOT NULL,
  content TEXT NOT NULL CHECK (length(content) <= 32000),
  consent_version TEXT NOT NULL CHECK (length(consent_version) BETWEEN 1 AND 64),
  updated_at TEXT NOT NULL,
  FOREIGN KEY (project_id) REFERENCES research_projects(id) ON DELETE CASCADE,
  FOREIGN KEY (account_id) REFERENCES accounts(id) ON DELETE RESTRICT
) STRICT;

CREATE TABLE research_folders (
  id TEXT PRIMARY KEY NOT NULL,
  account_id TEXT NOT NULL,
  name TEXT NOT NULL CHECK (length(name) BETWEEN 1 AND 100),
  created_at TEXT NOT NULL,
  UNIQUE (account_id, name),
  FOREIGN KEY (account_id) REFERENCES accounts(id) ON DELETE CASCADE
) STRICT;

CREATE TABLE research_tags (
  id TEXT PRIMARY KEY NOT NULL,
  account_id TEXT NOT NULL,
  name TEXT NOT NULL CHECK (length(name) BETWEEN 1 AND 50),
  created_at TEXT NOT NULL,
  UNIQUE (account_id, name),
  FOREIGN KEY (account_id) REFERENCES accounts(id) ON DELETE CASCADE
) STRICT;

CREATE TABLE research_plans (
  id TEXT PRIMARY KEY NOT NULL,
  project_id TEXT NOT NULL,
  account_id TEXT NOT NULL,
  mode TEXT NOT NULL CHECK (mode IN ('source_finder', 'deep_research', 'academic_research')),
  topic TEXT NOT NULL CHECK (length(topic) BETWEEN 3 AND 500),
  clarification TEXT CHECK (clarification IS NULL OR length(clarification) <= 4000),
  geography TEXT CHECK (geography IS NULL OR length(geography) <= 200),
  period_from TEXT,
  period_to TEXT,
  source_types_json TEXT NOT NULL CHECK (json_valid(source_types_json) AND json_type(source_types_json) = 'array'),
  citation_style TEXT NOT NULL CHECK (citation_style IN ('apa', 'oscola', 'chicago', 'gost')),
  source_target INTEGER NOT NULL CHECK (source_target BETWEEN 1 AND 300),
  estimated_units INTEGER NOT NULL CHECK (estimated_units > 0),
  estimated_microcredits INTEGER CHECK (estimated_microcredits IS NULL OR estimated_microcredits > 0),
  approved_max_microcredits INTEGER CHECK (approved_max_microcredits IS NULL OR approved_max_microcredits > 0),
  pricing_version_id TEXT,
  status TEXT NOT NULL CHECK (status IN ('draft', 'awaiting_approval', 'approved', 'blocked', 'cancelled')),
  idempotency_key TEXT NOT NULL CHECK (length(idempotency_key) BETWEEN 8 AND 128),
  request_hash TEXT NOT NULL CHECK (length(request_hash) = 64),
  created_at TEXT NOT NULL,
  approved_at TEXT,
  UNIQUE (account_id, idempotency_key),
  FOREIGN KEY (project_id) REFERENCES research_projects(id) ON DELETE RESTRICT,
  FOREIGN KEY (account_id) REFERENCES accounts(id) ON DELETE RESTRICT,
  FOREIGN KEY (pricing_version_id) REFERENCES pricing_versions(id) ON DELETE RESTRICT
) STRICT;

CREATE TABLE research_jobs (
  id TEXT PRIMARY KEY NOT NULL,
  plan_id TEXT NOT NULL UNIQUE,
  project_id TEXT NOT NULL,
  account_id TEXT NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('queued', 'running', 'paused', 'cancel_requested', 'cancelled', 'completed', 'failed', 'blocked')),
  current_step TEXT NOT NULL CHECK (length(current_step) BETWEEN 1 AND 64),
  completed_steps INTEGER NOT NULL DEFAULT 0 CHECK (completed_steps >= 0),
  total_steps INTEGER NOT NULL CHECK (total_steps BETWEEN 1 AND 1000),
  discovered_sources INTEGER NOT NULL DEFAULT 0 CHECK (discovered_sources >= 0),
  verified_sources INTEGER NOT NULL DEFAULT 0 CHECK (verified_sources >= 0),
  reservation_id TEXT,
  actual_cost_microcredits INTEGER CHECK (actual_cost_microcredits IS NULL OR actual_cost_microcredits >= 0),
  provider_request_id TEXT,
  error_code TEXT,
  started_at TEXT,
  finished_at TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  FOREIGN KEY (plan_id) REFERENCES research_plans(id) ON DELETE RESTRICT,
  FOREIGN KEY (project_id) REFERENCES research_projects(id) ON DELETE RESTRICT,
  FOREIGN KEY (account_id) REFERENCES accounts(id) ON DELETE RESTRICT,
  FOREIGN KEY (reservation_id) REFERENCES credit_reservations(id) ON DELETE RESTRICT,
  CHECK (completed_steps <= total_steps),
  CHECK (verified_sources <= discovered_sources)
) STRICT;
CREATE INDEX idx_research_jobs_concurrency ON research_jobs(account_id, status, created_at);

CREATE TABLE research_job_events (
  id TEXT PRIMARY KEY NOT NULL,
  job_id TEXT NOT NULL,
  account_id TEXT NOT NULL,
  event_type TEXT NOT NULL CHECK (length(event_type) BETWEEN 1 AND 64),
  payload_json TEXT NOT NULL DEFAULT '{}' CHECK (json_valid(payload_json)),
  created_at TEXT NOT NULL,
  FOREIGN KEY (job_id) REFERENCES research_jobs(id) ON DELETE RESTRICT,
  FOREIGN KEY (account_id) REFERENCES accounts(id) ON DELETE RESTRICT
) STRICT;
CREATE INDEX idx_research_job_events_job ON research_job_events(job_id, created_at);
CREATE TRIGGER research_job_events_no_update BEFORE UPDATE ON research_job_events
BEGIN SELECT RAISE(ABORT, 'research job events are append-only'); END;
CREATE TRIGGER research_job_events_no_delete BEFORE DELETE ON research_job_events
BEGIN SELECT RAISE(ABORT, 'research job events are append-only'); END;

CREATE TABLE research_checkpoints (
  job_id TEXT NOT NULL,
  sequence INTEGER NOT NULL CHECK (sequence > 0),
  account_id TEXT NOT NULL,
  step TEXT NOT NULL CHECK (length(step) BETWEEN 1 AND 64),
  state_json TEXT NOT NULL CHECK (json_valid(state_json)),
  state_hash TEXT NOT NULL CHECK (length(state_hash) = 64),
  created_at TEXT NOT NULL,
  PRIMARY KEY (job_id, sequence),
  FOREIGN KEY (job_id) REFERENCES research_jobs(id) ON DELETE RESTRICT,
  FOREIGN KEY (account_id) REFERENCES accounts(id) ON DELETE RESTRICT
) STRICT;

CREATE TABLE research_sources (
  id TEXT PRIMARY KEY NOT NULL,
  provider TEXT NOT NULL CHECK (provider IN ('openalex', 'crossref', 'semantic_scholar', 'unpaywall', 'legal_knowledge', 'lex_uz')),
  external_id TEXT NOT NULL,
  title TEXT NOT NULL CHECK (length(title) BETWEEN 1 AND 1000),
  authors_json TEXT NOT NULL CHECK (json_valid(authors_json) AND json_type(authors_json) = 'array'),
  published_at TEXT,
  doi TEXT,
  official_url TEXT NOT NULL CHECK (official_url LIKE 'https://%'),
  publisher TEXT,
  abstract TEXT,
  content_scope TEXT NOT NULL CHECK (content_scope IN ('metadata', 'abstract', 'full_text')),
  open_access INTEGER CHECK (open_access IS NULL OR open_access IN (0, 1)),
  verification_status TEXT NOT NULL CHECK (verification_status IN ('pending', 'verified', 'rejected', 'indeterminate')),
  retraction_status TEXT NOT NULL CHECK (retraction_status IN ('not_checked', 'no_signal', 'retracted', 'indeterminate')),
  verified_at TEXT,
  created_at TEXT NOT NULL,
  UNIQUE (provider, external_id),
  UNIQUE (doi)
) STRICT;
CREATE INDEX idx_research_sources_doi ON research_sources(doi);

CREATE TABLE research_job_sources (
  job_id TEXT NOT NULL,
  source_id TEXT NOT NULL,
  account_id TEXT NOT NULL,
  relevance_milli INTEGER CHECK (relevance_milli IS NULL OR relevance_milli BETWEEN 0 AND 1000),
  included INTEGER NOT NULL DEFAULT 0 CHECK (included IN (0, 1)),
  PRIMARY KEY (job_id, source_id),
  FOREIGN KEY (job_id) REFERENCES research_jobs(id) ON DELETE RESTRICT,
  FOREIGN KEY (source_id) REFERENCES research_sources(id) ON DELETE RESTRICT,
  FOREIGN KEY (account_id) REFERENCES accounts(id) ON DELETE RESTRICT
) STRICT;

CREATE TABLE research_reports (
  id TEXT PRIMARY KEY NOT NULL,
  job_id TEXT NOT NULL UNIQUE,
  project_id TEXT NOT NULL,
  account_id TEXT NOT NULL,
  report_type TEXT NOT NULL CHECK (report_type IN ('source_collection', 'analytical', 'literature_review', 'legal_comparison', 'bibliography', 'research_gap')),
  title TEXT NOT NULL CHECK (length(title) BETWEEN 1 AND 300),
  current_version INTEGER NOT NULL DEFAULT 1 CHECK (current_version > 0),
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  FOREIGN KEY (job_id) REFERENCES research_jobs(id) ON DELETE RESTRICT,
  FOREIGN KEY (project_id) REFERENCES research_projects(id) ON DELETE RESTRICT,
  FOREIGN KEY (account_id) REFERENCES accounts(id) ON DELETE RESTRICT
) STRICT;

CREATE TABLE research_report_versions (
  report_id TEXT NOT NULL,
  version INTEGER NOT NULL CHECK (version > 0),
  account_id TEXT NOT NULL,
  content_markdown TEXT NOT NULL CHECK (length(content_markdown) <= 1000000),
  content_hash TEXT NOT NULL CHECK (length(content_hash) = 64),
  edit_source TEXT NOT NULL CHECK (edit_source IN ('research', 'user', 'ai')),
  created_at TEXT NOT NULL,
  PRIMARY KEY (report_id, version),
  FOREIGN KEY (report_id) REFERENCES research_reports(id) ON DELETE RESTRICT,
  FOREIGN KEY (account_id) REFERENCES accounts(id) ON DELETE RESTRICT
) STRICT;

CREATE TABLE research_notes (
  id TEXT PRIMARY KEY NOT NULL,
  project_id TEXT NOT NULL,
  account_id TEXT NOT NULL,
  title TEXT NOT NULL CHECK (length(title) BETWEEN 1 AND 200),
  content TEXT NOT NULL CHECK (length(content) <= 100000),
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  FOREIGN KEY (project_id) REFERENCES research_projects(id) ON DELETE CASCADE,
  FOREIGN KEY (account_id) REFERENCES accounts(id) ON DELETE RESTRICT
) STRICT;
CREATE INDEX idx_research_notes_owner ON research_notes(account_id, project_id, updated_at DESC);

CREATE TABLE research_exports (
  id TEXT PRIMARY KEY NOT NULL,
  report_id TEXT NOT NULL,
  account_id TEXT NOT NULL,
  format TEXT NOT NULL CHECK (format IN ('pdf', 'docx', 'bibtex', 'ris', 'txt', 'markdown')),
  status TEXT NOT NULL CHECK (status IN ('ready_inline', 'blocked_storage', 'expired')),
  object_key TEXT,
  content_text TEXT,
  created_at TEXT NOT NULL,
  expires_at TEXT,
  FOREIGN KEY (report_id) REFERENCES research_reports(id) ON DELETE RESTRICT,
  FOREIGN KEY (account_id) REFERENCES accounts(id) ON DELETE RESTRICT,
  CHECK ((status = 'ready_inline' AND content_text IS NOT NULL AND object_key IS NULL) OR status <> 'ready_inline')
) STRICT;

CREATE TRIGGER research_project_memory_owner_insert
BEFORE INSERT ON research_project_memory
WHEN NOT EXISTS (SELECT 1 FROM research_projects p WHERE p.id = NEW.project_id AND p.account_id = NEW.account_id)
BEGIN SELECT RAISE(ABORT, 'research project ownership mismatch'); END;

UPDATE system_settings SET value_json = '"research_engine_foundation"', updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now') WHERE key = 'platform_status';
