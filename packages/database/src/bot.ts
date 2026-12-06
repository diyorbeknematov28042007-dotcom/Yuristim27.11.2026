import { AppError } from "@yuristim/errors";
import { runD1Operation, type D1ExecutionPolicy } from "./execution";

export type BotLocale = "uz" | "ru" | "en";
export type BotModel = "Lite" | "Pro";

export type BotChatState = {
  accountId: string;
  chatId: string;
  locale: BotLocale;
  activeModel: BotModel;
  activeConversationId: string | null;
  pendingAction: "onboarding_name" | null;
  lastUserMessageId: string | null;
  lastRunId: string | null;
  updatedAt: string;
};

type BotChatStateRow = {
  accountId: string;
  chatId: number;
  locale: BotLocale;
  activeModel: BotModel;
  activeConversationId: string | null;
  pendingAction: "onboarding_name" | null;
  lastUserMessageId: string | null;
  lastRunId: string | null;
  updatedAt: string;
};

const mapState = (row: BotChatStateRow): BotChatState => ({
  ...row,
  chatId: String(row.chatId),
});

export class D1BotRepository {
  constructor(
    private readonly database: D1Database,
    private readonly policy: D1ExecutionPolicy,
  ) {}

  async claimUpdate(input: {
    updateId: number;
    accountId: string;
    telegramUserId: string;
    chatId: string;
    eventType: "message" | "callback_query";
    leaseTokenHash: string;
    now: string;
    leaseExpiresAt: string;
  }): Promise<{ claimed: boolean; status: "processing" | "completed" | "busy" }> {
    await runD1Operation(
      () =>
        this.database
          .prepare(
            `INSERT OR IGNORE INTO bot_update_receipts (
              update_id, account_id, telegram_user_id, chat_id, event_type,
              status, received_at, updated_at
            ) VALUES (?1, ?2, ?3, ?4, ?5, 'received', ?6, ?6)`,
          )
          .bind(
            input.updateId,
            input.accountId,
            Number(input.telegramUserId),
            Number(input.chatId),
            input.eventType,
            input.now,
          )
          .run(),
      this.policy,
    );
    const claimed = await runD1Operation(
      () =>
        this.database
          .prepare(
            `UPDATE bot_update_receipts SET
              status = 'processing', attempts = attempts + 1, lease_token_hash = ?1,
              lease_expires_at = ?2, error_code = NULL, updated_at = ?3
            WHERE update_id = ?4
              AND account_id = ?5
              AND attempts < 20
              AND (
                status IN ('received', 'failed')
                OR (status = 'processing' AND lease_expires_at <= ?3)
              )
            RETURNING update_id`,
          )
          .bind(
            input.leaseTokenHash,
            input.leaseExpiresAt,
            input.now,
            input.updateId,
            input.accountId,
          )
          .first<{ update_id: number }>(),
      this.policy,
    );
    if (claimed !== null) return { claimed: true, status: "processing" };
    const current = await runD1Operation(
      () =>
        this.database
          .prepare(
            "SELECT status FROM bot_update_receipts WHERE update_id = ?1 AND account_id = ?2",
          )
          .bind(input.updateId, input.accountId)
          .first<{ status: "processing" | "completed" | "failed" | "received" }>(),
      this.policy,
    );
    if (current?.status === "completed") return { claimed: false, status: "completed" };
    return { claimed: false, status: "busy" };
  }

  async completeUpdate(input: {
    updateId: number;
    accountId: string;
    leaseTokenHash: string;
    now: string;
  }): Promise<void> {
    const result = await runD1Operation(
      () =>
        this.database
          .prepare(
            `UPDATE bot_update_receipts SET status = 'completed', completed_at = ?1,
              updated_at = ?1, lease_token_hash = NULL, lease_expires_at = NULL
            WHERE update_id = ?2 AND account_id = ?3 AND status = 'processing'
              AND lease_token_hash = ?4`,
          )
          .bind(input.now, input.updateId, input.accountId, input.leaseTokenHash)
          .run(),
      this.policy,
    );
    if (result.meta.changes !== 1) throw new AppError("CONFLICT", "Bot update lease is invalid");
  }

  async failUpdate(input: {
    updateId: number;
    accountId: string;
    leaseTokenHash: string;
    errorCode: string;
    now: string;
  }): Promise<void> {
    const result = await runD1Operation(
      () =>
        this.database
          .prepare(
            `UPDATE bot_update_receipts SET status = 'failed', error_code = ?1,
              updated_at = ?2, lease_token_hash = NULL, lease_expires_at = NULL
            WHERE update_id = ?3 AND account_id = ?4 AND status = 'processing'
              AND lease_token_hash = ?5`,
          )
          .bind(
            input.errorCode.slice(0, 64),
            input.now,
            input.updateId,
            input.accountId,
            input.leaseTokenHash,
          )
          .run(),
      this.policy,
    );
    if (result.meta.changes !== 1) throw new AppError("CONFLICT", "Bot update lease is invalid");
  }

  async getState(accountId: string, chatId: string): Promise<BotChatState | null> {
    const row = await runD1Operation(
      () =>
        this.database
          .prepare(
            `SELECT account_id AS accountId, chat_id AS chatId, locale,
              active_model AS activeModel, active_conversation_id AS activeConversationId,
              pending_action AS pendingAction, last_user_message_id AS lastUserMessageId,
              last_run_id AS lastRunId, updated_at AS updatedAt
            FROM bot_chat_states WHERE account_id = ?1 AND chat_id = ?2`,
          )
          .bind(accountId, Number(chatId))
          .first<BotChatStateRow>(),
      this.policy,
    );
    return row === null ? null : mapState(row);
  }

  async saveState(input: BotChatState): Promise<BotChatState> {
    await runD1Operation(
      () =>
        this.database
          .prepare(
            `INSERT INTO bot_chat_states (
              account_id, chat_id, locale, active_model, active_conversation_id,
              pending_action, last_user_message_id, last_run_id, updated_at
            ) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9)
            ON CONFLICT(account_id, chat_id) DO UPDATE SET
              locale = excluded.locale,
              active_model = excluded.active_model,
              active_conversation_id = excluded.active_conversation_id,
              pending_action = excluded.pending_action,
              last_user_message_id = excluded.last_user_message_id,
              last_run_id = excluded.last_run_id,
              updated_at = excluded.updated_at`,
          )
          .bind(
            input.accountId,
            Number(input.chatId),
            input.locale,
            input.activeModel,
            input.activeConversationId,
            input.pendingAction,
            input.lastUserMessageId,
            input.lastRunId,
            input.updatedAt,
          )
          .run(),
      this.policy,
    );
    return input;
  }

  async getSessionCredential(
    accountId: string,
    chatId: string,
    now: string,
  ): Promise<{
    sessionId: string;
    tokenCiphertext: string;
    tokenHash: string;
    expiresAt: string;
  } | null> {
    return runD1Operation(
      () =>
        this.database
          .prepare(
            `SELECT c.session_id AS sessionId, c.token_ciphertext AS tokenCiphertext,
              s.token_hash AS tokenHash, c.expires_at AS expiresAt
            FROM bot_session_credentials c
            JOIN auth_sessions s ON s.id = c.session_id
            WHERE c.account_id = ?1 AND c.chat_id = ?2 AND c.expires_at > ?3
              AND s.revoked_at IS NULL AND s.expires_at > ?3`,
          )
          .bind(accountId, Number(chatId), now)
          .first<{
            sessionId: string;
            tokenCiphertext: string;
            tokenHash: string;
            expiresAt: string;
          }>(),
      this.policy,
    );
  }

  async saveSessionCredential(input: {
    accountId: string;
    chatId: string;
    sessionId: string;
    tokenCiphertext: string;
    expiresAt: string;
    now: string;
  }): Promise<void> {
    await runD1Operation(
      () =>
        this.database
          .prepare(
            `INSERT INTO bot_session_credentials (
              account_id, chat_id, session_id, token_ciphertext, expires_at, updated_at
            ) VALUES (?1, ?2, ?3, ?4, ?5, ?6)
            ON CONFLICT(account_id, chat_id) DO UPDATE SET
              session_id = excluded.session_id,
              token_ciphertext = excluded.token_ciphertext,
              expires_at = excluded.expires_at,
              updated_at = excluded.updated_at`,
          )
          .bind(
            input.accountId,
            Number(input.chatId),
            input.sessionId,
            input.tokenCiphertext,
            input.expiresAt,
            input.now,
          )
          .run(),
      this.policy,
    );
  }
}
