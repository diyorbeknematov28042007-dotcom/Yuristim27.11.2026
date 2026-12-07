PRAGMA foreign_keys = ON;

CREATE TRIGGER ai_messages_owner_insert
BEFORE INSERT ON ai_messages
WHEN NOT EXISTS (SELECT 1 FROM ai_conversations c WHERE c.id = NEW.conversation_id AND c.account_id = NEW.account_id) OR (NEW.parent_message_id IS NOT NULL AND NOT EXISTS (SELECT 1 FROM ai_messages m WHERE m.id = NEW.parent_message_id AND m.account_id = NEW.account_id AND m.conversation_id = NEW.conversation_id))
BEGIN
  SELECT RAISE(ABORT, 'ownership mismatch');
END;

CREATE TRIGGER ai_messages_owner_update
BEFORE UPDATE ON ai_messages
WHEN NOT EXISTS (SELECT 1 FROM ai_conversations c WHERE c.id = NEW.conversation_id AND c.account_id = NEW.account_id) OR (NEW.parent_message_id IS NOT NULL AND NOT EXISTS (SELECT 1 FROM ai_messages m WHERE m.id = NEW.parent_message_id AND m.account_id = NEW.account_id AND m.conversation_id = NEW.conversation_id))
BEGIN
  SELECT RAISE(ABORT, 'ownership mismatch');
END;

CREATE TRIGGER ai_runs_owner_insert
BEFORE INSERT ON ai_runs
WHEN NOT EXISTS (SELECT 1 FROM ai_conversations c WHERE c.id = NEW.conversation_id AND c.account_id = NEW.account_id) OR NOT EXISTS (SELECT 1 FROM ai_messages m WHERE m.id = NEW.request_message_id AND m.account_id = NEW.account_id AND m.conversation_id = NEW.conversation_id) OR (NEW.reservation_id IS NOT NULL AND NOT EXISTS (SELECT 1 FROM credit_reservations r WHERE r.id = NEW.reservation_id AND r.account_id = NEW.account_id)) OR (NEW.response_message_id IS NOT NULL AND NOT EXISTS (SELECT 1 FROM ai_messages m WHERE m.id = NEW.response_message_id AND m.account_id = NEW.account_id AND m.conversation_id = NEW.conversation_id))
BEGIN
  SELECT RAISE(ABORT, 'ownership mismatch');
END;

CREATE TRIGGER ai_runs_owner_update
BEFORE UPDATE ON ai_runs
WHEN NOT EXISTS (SELECT 1 FROM ai_conversations c WHERE c.id = NEW.conversation_id AND c.account_id = NEW.account_id) OR NOT EXISTS (SELECT 1 FROM ai_messages m WHERE m.id = NEW.request_message_id AND m.account_id = NEW.account_id AND m.conversation_id = NEW.conversation_id) OR (NEW.reservation_id IS NOT NULL AND NOT EXISTS (SELECT 1 FROM credit_reservations r WHERE r.id = NEW.reservation_id AND r.account_id = NEW.account_id)) OR (NEW.response_message_id IS NOT NULL AND NOT EXISTS (SELECT 1 FROM ai_messages m WHERE m.id = NEW.response_message_id AND m.account_id = NEW.account_id AND m.conversation_id = NEW.conversation_id))
BEGIN
  SELECT RAISE(ABORT, 'ownership mismatch');
END;

CREATE TRIGGER ai_memories_owner_insert
BEFORE INSERT ON ai_memories
WHEN NEW.conversation_id IS NOT NULL AND NOT EXISTS (SELECT 1 FROM ai_conversations c WHERE c.id = NEW.conversation_id AND c.account_id = NEW.account_id)
BEGIN
  SELECT RAISE(ABORT, 'ownership mismatch');
END;

CREATE TRIGGER ai_memories_owner_update
BEFORE UPDATE ON ai_memories
WHEN NEW.conversation_id IS NOT NULL AND NOT EXISTS (SELECT 1 FROM ai_conversations c WHERE c.id = NEW.conversation_id AND c.account_id = NEW.account_id)
BEGIN
  SELECT RAISE(ABORT, 'ownership mismatch');
END;

CREATE TRIGGER financial_ledger_entries_owner_insert
BEFORE INSERT ON financial_ledger_entries
WHEN NOT EXISTS (SELECT 1 FROM credit_buckets b WHERE b.id = NEW.bucket_id AND b.account_id = NEW.account_id) OR NOT EXISTS (SELECT 1 FROM financial_operations o WHERE o.id = NEW.operation_id AND o.account_id = NEW.account_id)
BEGIN
  SELECT RAISE(ABORT, 'ownership mismatch');
END;

CREATE TRIGGER ai_conversations_owner_immutable
BEFORE UPDATE OF account_id ON ai_conversations
WHEN OLD.account_id <> NEW.account_id
BEGIN
  SELECT RAISE(ABORT, 'ownership reassignment forbidden');
END;

CREATE TRIGGER ai_messages_owner_immutable
BEFORE UPDATE OF account_id ON ai_messages
WHEN OLD.account_id <> NEW.account_id
BEGIN
  SELECT RAISE(ABORT, 'ownership reassignment forbidden');
END;

CREATE TRIGGER ai_runs_owner_immutable
BEFORE UPDATE OF account_id ON ai_runs
WHEN OLD.account_id <> NEW.account_id
BEGIN
  SELECT RAISE(ABORT, 'ownership reassignment forbidden');
END;

CREATE TRIGGER ai_memories_owner_immutable
BEFORE UPDATE OF account_id ON ai_memories
WHEN OLD.account_id <> NEW.account_id
BEGIN
  SELECT RAISE(ABORT, 'ownership reassignment forbidden');
END;

CREATE TRIGGER ai_pro_concurrency_insert
BEFORE INSERT ON ai_runs
WHEN NEW.model_name = 'Pro' AND NEW.status IN ('reserved', 'running')
  AND (SELECT COUNT(*) FROM ai_runs r WHERE r.account_id = NEW.account_id
       AND r.model_name = 'Pro' AND r.status IN ('reserved', 'running') ) >=
      CASE WHEN EXISTS (SELECT 1 FROM subscription_contracts s
          WHERE s.account_id = NEW.account_id AND s.status = 'active'
          AND julianday(s.starts_at) <= julianday('now') AND julianday(s.expires_at) > julianday('now'))
        THEN 5 ELSE 1 END
BEGIN
  SELECT RAISE(ABORT, 'concurrent Pro task limit');
END;

CREATE TRIGGER ai_pro_concurrency_update
BEFORE UPDATE ON ai_runs
WHEN NEW.model_name = 'Pro' AND NEW.status IN ('reserved', 'running')
  AND (SELECT COUNT(*) FROM ai_runs r WHERE r.account_id = NEW.account_id
       AND r.model_name = 'Pro' AND r.status IN ('reserved', 'running') AND r.id <> NEW.id) >=
      CASE WHEN EXISTS (SELECT 1 FROM subscription_contracts s
          WHERE s.account_id = NEW.account_id AND s.status = 'active'
          AND julianday(s.starts_at) <= julianday('now') AND julianday(s.expires_at) > julianday('now'))
        THEN 5 ELSE 1 END
BEGIN
  SELECT RAISE(ABORT, 'concurrent Pro task limit');
END;
