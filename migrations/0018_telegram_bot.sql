PRAGMA foreign_keys = ON;

CREATE TABLE bot_update_receipts (
  update_id INTEGER PRIMARY KEY NOT NULL CHECK (update_id > 0),
  account_id TEXT NOT NULL,
  telegram_user_id INTEGER NOT NULL CHECK (telegram_user_id > 0),
  chat_id INTEGER NOT NULL CHECK (chat_id > 0),
  event_type TEXT NOT NULL CHECK (event_type IN ('message', 'callback_query')),
  status TEXT NOT NULL DEFAULT 'received' CHECK (status IN ('received', 'processing', 'completed', 'failed')),
  attempts INTEGER NOT NULL DEFAULT 0 CHECK (attempts BETWEEN 0 AND 20),
  lease_token_hash TEXT CHECK (lease_token_hash IS NULL OR length(lease_token_hash) = 64),
  lease_expires_at TEXT,
  error_code TEXT CHECK (error_code IS NULL OR length(error_code) BETWEEN 1 AND 64),
  received_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  completed_at TEXT,
  CHECK (chat_id = telegram_user_id),
  FOREIGN KEY (account_id) REFERENCES accounts(id) ON DELETE CASCADE
) STRICT;

CREATE TRIGGER bot_update_account_identity_insert
BEFORE INSERT ON bot_update_receipts
WHEN NOT EXISTS (
  SELECT 1 FROM accounts
  WHERE id = NEW.account_id AND telegram_user_id = NEW.telegram_user_id
)
BEGIN
  SELECT RAISE(ABORT, 'bot account/Telegram identity mismatch');
END;

CREATE INDEX idx_bot_update_receipts_account ON bot_update_receipts(account_id, received_at);
CREATE INDEX idx_bot_update_receipts_lease ON bot_update_receipts(status, lease_expires_at);

CREATE TABLE bot_chat_states (
  account_id TEXT NOT NULL,
  chat_id INTEGER NOT NULL CHECK (chat_id > 0),
  locale TEXT NOT NULL DEFAULT 'uz' CHECK (locale IN ('uz', 'ru', 'en')),
  active_model TEXT NOT NULL DEFAULT 'Lite' CHECK (active_model IN ('Lite', 'Pro')),
  active_conversation_id TEXT,
  pending_action TEXT CHECK (pending_action IS NULL OR pending_action IN ('onboarding_name')),
  last_user_message_id TEXT CHECK (last_user_message_id IS NULL OR length(last_user_message_id) = 36),
  last_run_id TEXT CHECK (last_run_id IS NULL OR length(last_run_id) = 36),
  updated_at TEXT NOT NULL,
  PRIMARY KEY (account_id, chat_id),
  FOREIGN KEY (account_id) REFERENCES accounts(id) ON DELETE CASCADE,
  FOREIGN KEY (active_conversation_id) REFERENCES ai_conversations(id) ON DELETE SET NULL
) STRICT;

CREATE TRIGGER bot_chat_state_conversation_owner_insert
BEFORE INSERT ON bot_chat_states
WHEN NEW.active_conversation_id IS NOT NULL
  AND NOT EXISTS (
    SELECT 1 FROM ai_conversations
    WHERE id = NEW.active_conversation_id AND account_id = NEW.account_id
  )
BEGIN
  SELECT RAISE(ABORT, 'bot conversation/account mismatch');
END;

CREATE TRIGGER bot_chat_state_conversation_owner_update
BEFORE UPDATE OF active_conversation_id, account_id ON bot_chat_states
WHEN NEW.active_conversation_id IS NOT NULL
  AND NOT EXISTS (
    SELECT 1 FROM ai_conversations
    WHERE id = NEW.active_conversation_id AND account_id = NEW.account_id
  )
BEGIN
  SELECT RAISE(ABORT, 'bot conversation/account mismatch');
END;

CREATE TABLE bot_session_credentials (
  account_id TEXT NOT NULL,
  chat_id INTEGER NOT NULL CHECK (chat_id > 0),
  session_id TEXT NOT NULL UNIQUE,
  token_ciphertext TEXT NOT NULL,
  expires_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  PRIMARY KEY (account_id, chat_id),
  FOREIGN KEY (account_id) REFERENCES accounts(id) ON DELETE CASCADE,
  FOREIGN KEY (session_id) REFERENCES auth_sessions(id) ON DELETE CASCADE
) STRICT;

CREATE INDEX idx_bot_session_credentials_expiry ON bot_session_credentials(expires_at);

UPDATE system_settings
SET value_json = '"telegram_bot"', updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
WHERE key = 'platform_status';
