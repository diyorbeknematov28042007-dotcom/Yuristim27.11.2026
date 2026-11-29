PRAGMA foreign_keys = ON;

CREATE TABLE research_project_folders (
  project_id TEXT PRIMARY KEY NOT NULL,
  folder_id TEXT NOT NULL,
  account_id TEXT NOT NULL,
  assigned_at TEXT NOT NULL,
  FOREIGN KEY (project_id) REFERENCES research_projects(id) ON DELETE CASCADE,
  FOREIGN KEY (folder_id) REFERENCES research_folders(id) ON DELETE CASCADE,
  FOREIGN KEY (account_id) REFERENCES accounts(id) ON DELETE CASCADE
) STRICT;
CREATE INDEX idx_research_project_folders_owner ON research_project_folders(account_id, folder_id);

CREATE TABLE research_project_tags (
  project_id TEXT NOT NULL,
  tag_id TEXT NOT NULL,
  account_id TEXT NOT NULL,
  assigned_at TEXT NOT NULL,
  PRIMARY KEY (project_id, tag_id),
  FOREIGN KEY (project_id) REFERENCES research_projects(id) ON DELETE CASCADE,
  FOREIGN KEY (tag_id) REFERENCES research_tags(id) ON DELETE CASCADE,
  FOREIGN KEY (account_id) REFERENCES accounts(id) ON DELETE CASCADE
) STRICT;
CREATE INDEX idx_research_project_tags_owner ON research_project_tags(account_id, tag_id);

CREATE TABLE research_source_checks (
  id TEXT PRIMARY KEY NOT NULL,
  source_id TEXT NOT NULL,
  check_type TEXT NOT NULL CHECK (check_type IN (
    'doi', 'author', 'publisher', 'availability', 'retraction', 'legal_authority', 'full_text'
  )),
  status TEXT NOT NULL CHECK (status IN ('passed', 'failed', 'indeterminate')),
  evidence_json TEXT NOT NULL DEFAULT '{}' CHECK (json_valid(evidence_json)),
  checked_at TEXT NOT NULL,
  FOREIGN KEY (source_id) REFERENCES research_sources(id) ON DELETE RESTRICT
) STRICT;
CREATE INDEX idx_research_source_checks_source ON research_source_checks(source_id, checked_at DESC);
CREATE TRIGGER research_source_checks_no_update BEFORE UPDATE ON research_source_checks
BEGIN SELECT RAISE(ABORT, 'research source checks are append-only'); END;
CREATE TRIGGER research_source_checks_no_delete BEFORE DELETE ON research_source_checks
BEGIN SELECT RAISE(ABORT, 'research source checks are append-only'); END;

CREATE TABLE research_citation_audits (
  id TEXT PRIMARY KEY NOT NULL,
  report_id TEXT NOT NULL,
  account_id TEXT NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('passed', 'failed', 'blocked')),
  checked_sources INTEGER NOT NULL CHECK (checked_sources >= 0),
  issues_json TEXT NOT NULL DEFAULT '[]' CHECK (json_valid(issues_json) AND json_type(issues_json) = 'array'),
  created_at TEXT NOT NULL,
  FOREIGN KEY (report_id) REFERENCES research_reports(id) ON DELETE RESTRICT,
  FOREIGN KEY (account_id) REFERENCES accounts(id) ON DELETE RESTRICT
) STRICT;
CREATE INDEX idx_research_citation_audits_report ON research_citation_audits(report_id, created_at DESC);
CREATE TRIGGER research_citation_audits_no_update BEFORE UPDATE ON research_citation_audits
BEGIN SELECT RAISE(ABORT, 'research citation audits are append-only'); END;
CREATE TRIGGER research_citation_audits_no_delete BEFORE DELETE ON research_citation_audits
BEGIN SELECT RAISE(ABORT, 'research citation audits are append-only'); END;

CREATE TRIGGER research_plan_owner_insert
BEFORE INSERT ON research_plans
WHEN NOT EXISTS (
  SELECT 1 FROM research_projects p WHERE p.id = NEW.project_id AND p.account_id = NEW.account_id
)
BEGIN SELECT RAISE(ABORT, 'research plan ownership mismatch'); END;

CREATE TRIGGER research_job_owner_insert
BEFORE INSERT ON research_jobs
WHEN NOT EXISTS (
  SELECT 1 FROM research_plans p
  WHERE p.id = NEW.plan_id AND p.project_id = NEW.project_id AND p.account_id = NEW.account_id
)
BEGIN SELECT RAISE(ABORT, 'research job ownership mismatch'); END;

CREATE TRIGGER research_job_source_owner_insert
BEFORE INSERT ON research_job_sources
WHEN NOT EXISTS (
  SELECT 1 FROM research_jobs j WHERE j.id = NEW.job_id AND j.account_id = NEW.account_id
)
BEGIN SELECT RAISE(ABORT, 'research job source ownership mismatch'); END;

CREATE TRIGGER research_report_owner_insert
BEFORE INSERT ON research_reports
WHEN NOT EXISTS (
  SELECT 1 FROM research_jobs j
  WHERE j.id = NEW.job_id AND j.project_id = NEW.project_id AND j.account_id = NEW.account_id
)
BEGIN SELECT RAISE(ABORT, 'research report ownership mismatch'); END;

CREATE TRIGGER research_report_version_owner_insert
BEFORE INSERT ON research_report_versions
WHEN NOT EXISTS (
  SELECT 1 FROM research_reports r WHERE r.id = NEW.report_id AND r.account_id = NEW.account_id
)
BEGIN SELECT RAISE(ABORT, 'research report version ownership mismatch'); END;

CREATE TRIGGER research_note_owner_insert
BEFORE INSERT ON research_notes
WHEN NOT EXISTS (
  SELECT 1 FROM research_projects p WHERE p.id = NEW.project_id AND p.account_id = NEW.account_id
)
BEGIN SELECT RAISE(ABORT, 'research note ownership mismatch'); END;

CREATE TRIGGER research_project_folder_owner_insert
BEFORE INSERT ON research_project_folders
WHEN NOT EXISTS (
  SELECT 1 FROM research_projects p
  JOIN research_folders f ON f.id = NEW.folder_id
  WHERE p.id = NEW.project_id AND p.account_id = NEW.account_id AND f.account_id = NEW.account_id
)
BEGIN SELECT RAISE(ABORT, 'research folder ownership mismatch'); END;

CREATE TRIGGER research_project_tag_owner_insert
BEFORE INSERT ON research_project_tags
WHEN NOT EXISTS (
  SELECT 1 FROM research_projects p
  JOIN research_tags t ON t.id = NEW.tag_id
  WHERE p.id = NEW.project_id AND p.account_id = NEW.account_id AND t.account_id = NEW.account_id
)
BEGIN SELECT RAISE(ABORT, 'research tag ownership mismatch'); END;

CREATE TRIGGER research_citation_audit_owner_insert
BEFORE INSERT ON research_citation_audits
WHEN NOT EXISTS (
  SELECT 1 FROM research_reports r WHERE r.id = NEW.report_id AND r.account_id = NEW.account_id
)
BEGIN SELECT RAISE(ABORT, 'research citation audit ownership mismatch'); END;
