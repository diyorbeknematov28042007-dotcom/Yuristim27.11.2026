PRAGMA foreign_keys = ON;
CREATE TABLE private_files (
  id TEXT PRIMARY KEY NOT NULL,
  account_id TEXT NOT NULL REFERENCES accounts(id) ON DELETE RESTRICT,
  idempotency_key TEXT NOT NULL,
  request_hash TEXT NOT NULL CHECK(length(request_hash)=64),
  purpose TEXT NOT NULL CHECK (purpose IN ('document','verification','research','account_export')),
  name TEXT NOT NULL CHECK (length(name) BETWEEN 1 AND 180),
  media_type TEXT NOT NULL,
  expected_bytes INTEGER NOT NULL CHECK (expected_bytes BETWEEN 1 AND 52428800),
  status TEXT NOT NULL CHECK (status IN ('uploading','ready','quarantined','deleted')),
  expires_at TEXT NOT NULL,
  created_at TEXT NOT NULL,
  UNIQUE(id, account_id),
  UNIQUE(account_id,idempotency_key)
) STRICT;
CREATE INDEX private_files_expiry ON private_files(status, expires_at);
CREATE TABLE private_file_chunks (
  file_id TEXT NOT NULL REFERENCES private_files(id) ON DELETE RESTRICT,
  sequence INTEGER NOT NULL CHECK (sequence BETWEEN 0 AND 99),
  bytes INTEGER NOT NULL CHECK (bytes BETWEEN 1 AND 524288),
  sha256 TEXT NOT NULL CHECK(length(sha256)=64),
  stored INTEGER NOT NULL DEFAULT 0 CHECK(stored IN (0,1)),
  PRIMARY KEY(file_id, sequence)
) STRICT;
CREATE TRIGGER private_file_owner_immutable BEFORE UPDATE OF account_id ON private_files
BEGIN SELECT RAISE(ABORT, 'private file owner is immutable'); END;
CREATE TABLE durable_tasks (
  id TEXT PRIMARY KEY NOT NULL,
  kind TEXT NOT NULL CHECK(kind IN ('account_export','research')),
  entity_id TEXT NOT NULL,
  account_id TEXT NOT NULL REFERENCES accounts(id) ON DELETE RESTRICT,
  status TEXT NOT NULL DEFAULT 'queued' CHECK(status IN ('queued','running','completed','failed','reconciliation_required')),
  step TEXT NOT NULL DEFAULT 'start',
  attempts INTEGER NOT NULL DEFAULT 0 CHECK(attempts>=0),
  next_attempt_at TEXT NOT NULL,
  lease_token TEXT,
  lease_until TEXT,
  result_json TEXT CHECK(result_json IS NULL OR json_valid(result_json)),
  error_code TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  UNIQUE(kind, entity_id)
) STRICT;
CREATE INDEX durable_tasks_due ON durable_tasks(status, next_attempt_at);
CREATE TABLE operational_checks (
  name TEXT PRIMARY KEY NOT NULL,
  status TEXT NOT NULL CHECK(status IN ('passed','failed','blocked')),
  checked_at TEXT NOT NULL,
  details_json TEXT NOT NULL DEFAULT '{}' CHECK(json_valid(details_json))
) STRICT;
CREATE TABLE operational_incidents (
  id TEXT PRIMARY KEY NOT NULL,
  fingerprint TEXT NOT NULL UNIQUE,
  kind TEXT NOT NULL,
  status TEXT NOT NULL CHECK(status IN ('open','resolved')),
  opened_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  delivery_status TEXT NOT NULL DEFAULT 'pending' CHECK(delivery_status IN ('pending','delivered','blocked'))
) STRICT;
INSERT INTO feature_flags(key, enabled, description) VALUES
 ('private_storage',0,'Encrypted private uploads and account exports'),
 ('durable_research',0,'Checkpointed research execution'),
 ('operational_monitoring',1,'Private operational checks and incident inventory');
CREATE TRIGGER private_upload_quota BEFORE INSERT ON private_files
WHEN (SELECT count(*) FROM private_files WHERE account_id=NEW.account_id AND status='uploading' AND expires_at>NEW.created_at) >=
 CASE WHEN EXISTS(SELECT 1 FROM subscription_contracts WHERE account_id=NEW.account_id AND status='active' AND starts_at<=NEW.created_at AND expires_at>NEW.created_at) THEN 10 ELSE 3 END
BEGIN SELECT RAISE(ABORT, 'pending upload quota exceeded'); END;
CREATE TABLE token_reservation_rates (
 reservation_id TEXT NOT NULL REFERENCES credit_reservations(id) ON DELETE RESTRICT,
 component TEXT NOT NULL CHECK(component IN ('input','cached_input','output')),
 price_version_id TEXT NOT NULL REFERENCES pricing_versions(id) ON DELETE RESTRICT,
 micro_uzs_per_million INTEGER NOT NULL CHECK(micro_uzs_per_million>=0),
 PRIMARY KEY(reservation_id,component)
) STRICT;
CREATE TRIGGER token_rates_no_update BEFORE UPDATE ON token_reservation_rates
BEGIN SELECT RAISE(ABORT,'token rate snapshots are immutable'); END;
CREATE TRIGGER token_rates_no_delete BEFORE DELETE ON token_reservation_rates
BEGIN SELECT RAISE(ABORT,'token rate snapshots are immutable'); END;
CREATE TRIGGER research_job_concurrency_insert BEFORE INSERT ON research_jobs
WHEN NEW.status IN ('queued','running','paused','cancel_requested') AND
 (SELECT count(*) FROM research_jobs WHERE account_id=NEW.account_id AND status IN ('queued','running','paused','cancel_requested'))>=3
BEGIN SELECT RAISE(ABORT,'concurrent Research task limit reached'); END;
CREATE TRIGGER research_job_concurrency_update BEFORE UPDATE OF status ON research_jobs
WHEN NEW.status IN ('queued','running','paused','cancel_requested') AND OLD.status NOT IN ('queued','running','paused','cancel_requested') AND
 (SELECT count(*) FROM research_jobs WHERE account_id=NEW.account_id AND status IN ('queued','running','paused','cancel_requested'))>=3
BEGIN SELECT RAISE(ABORT,'concurrent Research task limit reached'); END;
CREATE TRIGGER durable_task_identity_immutable BEFORE UPDATE OF kind,entity_id,account_id ON durable_tasks
BEGIN SELECT RAISE(ABORT,'durable task identity is immutable'); END;
