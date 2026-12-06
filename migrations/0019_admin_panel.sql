PRAGMA foreign_keys = ON;

CREATE TABLE admin_actions (
  id TEXT PRIMARY KEY NOT NULL,
  actor_account_id TEXT NOT NULL,
  action TEXT NOT NULL CHECK (length(action) BETWEEN 3 AND 96),
  target_type TEXT NOT NULL CHECK (length(target_type) BETWEEN 3 AND 64),
  target_id TEXT,
  reason_hash TEXT CHECK (reason_hash IS NULL OR length(reason_hash) = 64),
  metadata_json TEXT NOT NULL DEFAULT '{}' CHECK (json_valid(metadata_json)),
  request_id TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  FOREIGN KEY (actor_account_id) REFERENCES accounts(id) ON DELETE RESTRICT
) STRICT;
CREATE INDEX idx_admin_actions_created ON admin_actions(created_at DESC);
CREATE INDEX idx_admin_actions_actor ON admin_actions(actor_account_id, created_at DESC);
CREATE TRIGGER admin_actions_no_update BEFORE UPDATE ON admin_actions
BEGIN SELECT RAISE(ABORT, 'admin actions are append-only'); END;
CREATE TRIGGER admin_actions_no_delete BEFORE DELETE ON admin_actions
BEGIN SELECT RAISE(ABORT, 'admin actions are append-only'); END;

CREATE TABLE admin_sensitive_access_grants (
  id TEXT PRIMARY KEY NOT NULL,
  actor_account_id TEXT NOT NULL,
  target_account_id TEXT NOT NULL,
  scope TEXT NOT NULL CHECK (scope IN ('telegram_identity', 'security_history')),
  reason_hash TEXT NOT NULL CHECK (length(reason_hash) = 64),
  expires_at TEXT NOT NULL,
  revoked_at TEXT,
  request_id TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  CHECK (expires_at > created_at),
  FOREIGN KEY (actor_account_id) REFERENCES accounts(id) ON DELETE RESTRICT,
  FOREIGN KEY (target_account_id) REFERENCES accounts(id) ON DELETE RESTRICT
) STRICT;
CREATE INDEX idx_admin_sensitive_access_active
ON admin_sensitive_access_grants(actor_account_id, target_account_id, scope, expires_at);
CREATE TRIGGER admin_sensitive_access_no_update
BEFORE UPDATE OF actor_account_id, target_account_id, scope, reason_hash, expires_at,
  request_id, created_at ON admin_sensitive_access_grants
BEGIN SELECT RAISE(ABORT, 'sensitive access evidence is immutable'); END;
CREATE TRIGGER admin_sensitive_access_no_delete BEFORE DELETE ON admin_sensitive_access_grants
BEGIN SELECT RAISE(ABORT, 'sensitive access evidence is append-only'); END;

CREATE TABLE support_tickets (
  id TEXT PRIMARY KEY NOT NULL,
  account_id TEXT,
  category TEXT NOT NULL CHECK (category IN ('technical', 'billing', 'legal_service', 'complaint', 'privacy', 'security', 'other')),
  priority TEXT NOT NULL CHECK (priority IN ('P0', 'P1', 'P2', 'P3')),
  status TEXT NOT NULL CHECK (status IN ('open', 'assigned', 'in_progress', 'pending', 'resolved', 'closed', 'reopened')),
  subject TEXT NOT NULL CHECK (length(subject) BETWEEN 3 AND 160),
  assigned_admin_id TEXT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  FOREIGN KEY (account_id) REFERENCES accounts(id) ON DELETE SET NULL,
  FOREIGN KEY (assigned_admin_id) REFERENCES accounts(id) ON DELETE SET NULL
) STRICT;
CREATE INDEX idx_support_tickets_queue ON support_tickets(status, priority, created_at);

CREATE TABLE support_ticket_events (
  id TEXT PRIMARY KEY NOT NULL,
  ticket_id TEXT NOT NULL,
  actor_account_id TEXT,
  event_type TEXT NOT NULL CHECK (event_type IN ('created', 'assigned', 'status_changed', 'note_added')),
  from_status TEXT,
  to_status TEXT,
  note_hash TEXT CHECK (note_hash IS NULL OR length(note_hash) = 64),
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  FOREIGN KEY (ticket_id) REFERENCES support_tickets(id) ON DELETE RESTRICT,
  FOREIGN KEY (actor_account_id) REFERENCES accounts(id) ON DELETE SET NULL
) STRICT;
CREATE INDEX idx_support_ticket_events_ticket ON support_ticket_events(ticket_id, created_at);
CREATE TRIGGER support_ticket_events_no_update BEFORE UPDATE ON support_ticket_events
BEGIN SELECT RAISE(ABORT, 'support ticket events are append-only'); END;
CREATE TRIGGER support_ticket_events_no_delete BEFORE DELETE ON support_ticket_events
BEGIN SELECT RAISE(ABORT, 'support ticket events are append-only'); END;

CREATE TABLE notification_templates (
  id TEXT PRIMARY KEY NOT NULL,
  template_key TEXT NOT NULL,
  locale TEXT NOT NULL CHECK (locale IN ('uz', 'ru', 'en')),
  channel TEXT NOT NULL CHECK (channel IN ('telegram', 'web', 'mini_app')),
  title TEXT NOT NULL CHECK (length(title) BETWEEN 1 AND 160),
  body TEXT NOT NULL CHECK (length(body) BETWEEN 1 AND 4000),
  enabled INTEGER NOT NULL DEFAULT 0 CHECK (enabled IN (0, 1)),
  version INTEGER NOT NULL CHECK (version > 0),
  created_by_account_id TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  UNIQUE (template_key, locale, channel, version),
  FOREIGN KEY (created_by_account_id) REFERENCES accounts(id) ON DELETE RESTRICT
) STRICT;
CREATE INDEX idx_notification_templates_key ON notification_templates(template_key, locale, channel);

INSERT INTO system_settings (key, value_json, is_public)
VALUES ('maintenance_mode', 'false', 1)
ON CONFLICT(key) DO NOTHING;

UPDATE system_settings
SET value_json = '"admin_panel"', updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
WHERE key = 'platform_status';
