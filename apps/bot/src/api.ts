import type { Locale, Model, TelegramUser } from "@yuristim/bot";
import { hmac, toHex } from "@yuristim/security";

export type BotState = {
  accountId: string;
  chatId: string;
  locale: Locale;
  activeModel: Model;
  activeConversationId: string | null;
  pendingAction: "onboarding_name" | null;
  lastUserMessageId: string | null;
  lastRunId: string | null;
  updatedAt: string;
};

export type BotSession = {
  accountId: string;
  accessToken: string;
  expiresAt: string;
  onboardingRequired: boolean;
};

type ApiEnvelope<T> =
  | { success: true; data: T }
  | { success: false; error: { code: string; message: string; details?: unknown } };

export class BackendError extends Error {
  constructor(
    readonly code: string,
    readonly status: number,
    message: string,
  ) {
    super(message);
  }
}

type BackendEnv = {
  API: Fetcher;
  BOT_ADAPTER_SECRET?: string;
};

const requireSecret = (value: string | undefined): string => {
  if (value === undefined || value.length < 16)
    throw new BackendError("UNAVAILABLE", 503, "Bot adapter secret unavailable");
  return value;
};

const readEnvelope = async <T>(response: Response): Promise<T> => {
  const payload = (await response.json().catch(() => null)) as ApiEnvelope<T> | null;
  if (payload === null)
    throw new BackendError("SERVICE_UNAVAILABLE", response.status, "Invalid API response");
  if (!response.ok || !payload.success) {
    const error = payload.success ? null : payload.error;
    throw new BackendError(
      error?.code ?? "SERVICE_UNAVAILABLE",
      response.status,
      error?.message ?? "API request failed",
    );
  }
  return payload.data;
};

export class BackendClient {
  constructor(private readonly env: BackendEnv) {}

  private async signed<T>(path: string, payload: Record<string, unknown>): Promise<T> {
    const body = JSON.stringify({ ...payload, nonce: crypto.randomUUID() });
    const timestamp = String(Math.floor(Date.now() / 1_000));
    const signature = toHex(
      await hmac("SHA-256", requireSecret(this.env.BOT_ADAPTER_SECRET), `${timestamp}.${body}`),
    );
    return readEnvelope<T>(
      await this.env.API.fetch(
        new Request(`https://yuristim-api.internal${path}`, {
          method: "POST",
          headers: {
            "content-type": "application/json",
            "x-yuristim-bot-timestamp": timestamp,
            "x-yuristim-bot-signature": signature,
          },
          body,
        }),
      ),
    );
  }

  async session(user: TelegramUser, chatId: string): Promise<BotSession> {
    return this.signed<BotSession>("/api/v1/auth/telegram/bot/session", {
      telegramUserId: String(user.id),
      chatId,
      username: user.username,
      displayName: [user.first_name, user.last_name].filter(Boolean).join(" ").slice(0, 128),
      languageCode: user.language_code,
      deviceName: "Telegram Bot",
      requestNonce: crypto.randomUUID(),
    });
  }

  claim(input: {
    updateId: number;
    accountId: string;
    telegramUserId: string;
    chatId: string;
    eventType: "message" | "callback_query";
  }): Promise<{
    claimed: boolean;
    status: "processing" | "completed" | "busy";
    leaseToken?: string;
  }> {
    return this.signed("/api/v1/bot/updates/claim", input);
  }

  complete(
    updateId: number,
    accountId: string,
    chatId: string,
    leaseToken: string,
  ): Promise<unknown> {
    return this.signed("/api/v1/bot/updates/complete", { updateId, accountId, chatId, leaseToken });
  }

  fail(
    updateId: number,
    accountId: string,
    chatId: string,
    leaseToken: string,
    errorCode: string,
  ): Promise<unknown> {
    return this.signed("/api/v1/bot/updates/fail", {
      updateId,
      accountId,
      chatId,
      leaseToken,
      errorCode,
    });
  }

  async state(accountId: string, chatId: string): Promise<BotState | null> {
    return (
      await this.signed<{ state: BotState | null }>("/api/v1/bot/state/get", { accountId, chatId })
    ).state;
  }

  async setState(state: BotState): Promise<BotState> {
    return (
      await this.signed<{ state: BotState }>("/api/v1/bot/state/set", {
        accountId: state.accountId,
        chatId: state.chatId,
        locale: state.locale,
        activeModel: state.activeModel,
        activeConversationId: state.activeConversationId,
        pendingAction: state.pendingAction,
        lastUserMessageId: state.lastUserMessageId,
        lastRunId: state.lastRunId,
      })
    ).state;
  }

  request<T>(accessToken: string, path: string, init: RequestInit = {}): Promise<T> {
    const headers = new Headers(init.headers);
    headers.set("authorization", `Bearer ${accessToken}`);
    if (init.body !== undefined) headers.set("content-type", "application/json");
    return this.env.API.fetch(
      new Request(`https://yuristim-api.internal${path}`, { ...init, headers }),
    ).then(readEnvelope<T>);
  }

  stream(
    accessToken: string,
    conversationId: string,
    content: string,
    maxMicrocredits: number,
    idempotencyKey: string,
  ): Promise<Response> {
    return this.env.API.fetch(
      new Request(
        `https://yuristim-api.internal/api/v1/ai/conversations/${conversationId}/stream`,
        {
          method: "POST",
          headers: {
            authorization: `Bearer ${accessToken}`,
            "content-type": "application/json",
            "idempotency-key": idempotencyKey,
          },
          body: JSON.stringify({ content, maxMicrocredits }),
        },
      ),
    );
  }

  read<T>(response: Response): Promise<T> {
    return readEnvelope<T>(response);
  }
}
