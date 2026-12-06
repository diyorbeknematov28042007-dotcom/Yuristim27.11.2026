import { env, SELF } from "cloudflare:test";
import { bearerHeaders, signedBotRequest } from "../helpers/auth";
import { describe, expect, it } from "vitest";

const dataOf = async <T>(response: Response): Promise<T> => {
  const payload = await response.json<{ data: T }>();
  return payload.data;
};

describe("Telegram bot integration boundary", () => {
  it("reuses one encrypted bot session per private chat", async () => {
    const payload = {
      telegramUserId: "850009001",
      chatId: "850009001",
      displayName: "Synthetic Bot User",
      username: "bot_user_9001",
      languageCode: "uz",
    };
    const first = await SELF.fetch(
      await signedBotRequest("/api/v1/auth/telegram/bot/session", payload),
    );
    const second = await SELF.fetch(
      await signedBotRequest("/api/v1/auth/telegram/bot/session", payload),
    );
    expect(first.status).toBe(200);
    expect(second.status).toBe(200);
    const firstData = await dataOf<{ accessToken: string; accountId: string }>(first);
    const secondData = await dataOf<{ accessToken: string; accountId: string }>(second);
    expect(secondData).toMatchObject({
      accountId: firstData.accountId,
      accessToken: firstData.accessToken,
    });
    const count = await env.DB.prepare(
      "SELECT count(*) AS count FROM auth_sessions WHERE account_id = ?1 AND platform = 'bot'",
    )
      .bind(firstData.accountId)
      .first<{ count: number }>();
    expect(count?.count).toBe(1);
    expect(
      await SELF.fetch("https://example.test/api/v1/account", {
        headers: bearerHeaders(firstData.accessToken),
      }),
    ).toMatchObject({ status: 200 });
  });

  it("leases, deduplicates and completes one Telegram update", async () => {
    const sessionResponse = await SELF.fetch(
      await signedBotRequest("/api/v1/auth/telegram/bot/session", {
        telegramUserId: "850009002",
        chatId: "850009002",
        displayName: "Synthetic Bot User",
      }),
    );
    const session = await dataOf<{ accountId: string }>(sessionResponse);
    const claimPayload = {
      updateId: 99002,
      accountId: session.accountId,
      telegramUserId: "850009002",
      chatId: "850009002",
      eventType: "message",
    };
    const first = await SELF.fetch(
      await signedBotRequest("/api/v1/bot/updates/claim", claimPayload),
    );
    const claimed = await dataOf<{
      claimed: boolean;
      status: string;
      leaseToken: string;
    }>(first);
    expect(claimed).toMatchObject({ claimed: true, status: "processing" });

    const busy = await SELF.fetch(
      await signedBotRequest("/api/v1/bot/updates/claim", claimPayload),
    );
    expect(await dataOf(busy)).toMatchObject({ claimed: false, status: "busy" });

    const complete = await SELF.fetch(
      await signedBotRequest("/api/v1/bot/updates/complete", {
        updateId: 99002,
        accountId: session.accountId,
        chatId: "850009002",
        leaseToken: claimed.leaseToken,
      }),
    );
    expect(complete.status).toBe(200);
    const duplicate = await SELF.fetch(
      await signedBotRequest("/api/v1/bot/updates/claim", claimPayload),
    );
    expect(await dataOf(duplicate)).toMatchObject({ claimed: false, status: "completed" });
  });

  it("stores account-isolated bot state and rejects cross-account conversations", async () => {
    const sessionResponse = await SELF.fetch(
      await signedBotRequest("/api/v1/auth/telegram/bot/session", {
        telegramUserId: "850009003",
        chatId: "850009003",
        displayName: "Synthetic Bot User",
      }),
    );
    const session = await dataOf<{ accountId: string; accessToken: string }>(sessionResponse);
    const conversation = await SELF.fetch("https://example.test/api/v1/ai/conversations", {
      method: "POST",
      headers: bearerHeaders(session.accessToken),
      body: JSON.stringify({ model: "Lite", title: "Telegram" }),
    });
    const conversationData = await dataOf<{ id: string }>(conversation);
    const saved = await SELF.fetch(
      await signedBotRequest("/api/v1/bot/state/set", {
        accountId: session.accountId,
        chatId: "850009003",
        locale: "uz",
        activeModel: "Lite",
        activeConversationId: conversationData.id,
        pendingAction: null,
        lastUserMessageId: null,
        lastRunId: null,
      }),
    );
    expect(saved.status).toBe(200);
    const read = await SELF.fetch(
      await signedBotRequest("/api/v1/bot/state/get", {
        accountId: session.accountId,
        chatId: "850009003",
      }),
    );
    expect(await dataOf<{ state: { activeConversationId: string } }>(read)).toMatchObject({
      state: { activeConversationId: conversationData.id },
    });

    await env.DB.prepare("INSERT INTO accounts (id, telegram_user_id) VALUES (?1, ?2)")
      .bind("other-bot-account", 850009004)
      .run();
    await expect(
      env.DB.prepare(
        `INSERT INTO bot_chat_states (
          account_id, chat_id, locale, active_model, active_conversation_id, updated_at
        ) VALUES (?1, ?2, 'uz', 'Lite', ?3, ?4)`,
      )
        .bind("other-bot-account", 850009004, conversationData.id, new Date().toISOString())
        .run(),
    ).rejects.toThrow(/mismatch/);
  });
});
