type TelegramEnvelope<T> =
  { ok: true; result: T } | { ok: false; description?: string; error_code?: number };

export class TelegramError extends Error {
  constructor(readonly code: string) {
    super("Telegram API request failed");
  }
}

type TelegramEnv = {
  TELEGRAM_BOT_TOKEN?: string;
  TELEGRAM_API_BASE_URL?: string;
};

export class TelegramClient {
  constructor(private readonly env: TelegramEnv) {}

  private async call<T>(method: string, payload: Record<string, unknown>): Promise<T> {
    const token = this.env.TELEGRAM_BOT_TOKEN;
    if (token === undefined || token.length < 20) throw new TelegramError("BOT_TOKEN_UNAVAILABLE");
    const base = this.env.TELEGRAM_API_BASE_URL ?? "https://api.telegram.org";
    const response = await fetch(`${base}/bot${token}/${method}`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(10_000),
    });
    const result = (await response.json().catch(() => null)) as TelegramEnvelope<T> | null;
    if (!response.ok || result === null || !result.ok) {
      throw new TelegramError(`TELEGRAM_${response.status}`);
    }
    return result.result;
  }

  sendMessage(
    chatId: string,
    value: string,
    replyMarkup?: Record<string, unknown>,
  ): Promise<{ message_id: number }> {
    return this.call("sendMessage", {
      chat_id: chatId,
      text: value,
      link_preview_options: { is_disabled: true },
      ...(replyMarkup === undefined ? {} : { reply_markup: replyMarkup }),
    });
  }

  editMessage(
    chatId: string,
    messageId: number,
    value: string,
    replyMarkup?: Record<string, unknown>,
  ): Promise<unknown> {
    return this.call("editMessageText", {
      chat_id: chatId,
      message_id: messageId,
      text: value,
      link_preview_options: { is_disabled: true },
      ...(replyMarkup === undefined ? {} : { reply_markup: replyMarkup }),
    });
  }

  answerCallback(callbackQueryId: string, value?: string): Promise<unknown> {
    return this.call("answerCallbackQuery", {
      callback_query_id: callbackQueryId,
      ...(value === undefined ? {} : { text: value.slice(0, 200) }),
    });
  }

  sendTyping(chatId: string): Promise<unknown> {
    return this.call("sendChatAction", { chat_id: chatId, action: "typing" });
  }
}
