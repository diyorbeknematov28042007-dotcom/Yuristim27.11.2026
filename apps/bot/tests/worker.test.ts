import { handleRequest, type BotEnv } from "../src/index";
import { afterEach, describe, expect, it, vi } from "vitest";

const ok = <T>(data: T, status = 200): Response =>
  Response.json({ success: true, data, meta: { requestId: "test" } }, { status });

const update = (value: Record<string, unknown> = {}) => ({
  update_id: 7001,
  message: {
    message_id: 10,
    chat: { id: 850000100, type: "private" },
    from: {
      id: 850000100,
      first_name: "Synthetic",
      username: "synthetic_user",
      language_code: "uz",
    },
    text: "/start",
    ...value,
  },
});

const makeEnv = (api: (request: Request) => Promise<Response>): BotEnv =>
  ({
    APP_ENV: "staging",
    MINI_APP_URL: "https://yuristim-frontend-v3-staging.diyorbeknematov28042007.workers.dev",
    BOT_DEFAULT_MAX_CREDITS: "200",
    API: {
      fetch: api,
      connect: () => {
        throw new Error("Connect is unavailable in this test");
      },
    },
    TELEGRAM_BOT_TOKEN: "synthetic-telegram-token-for-bot-tests",
    TELEGRAM_WEBHOOK_SECRET: "synthetic_webhook_secret_123",
    BOT_ADAPTER_SECRET: "synthetic-bot-adapter-secret-for-tests",
    BOT_USERNAME: "YuristimStageBot",
    TELEGRAM_API_BASE_URL: "https://telegram.test",
  }) satisfies BotEnv;

const webhook = (body: unknown, secret = "synthetic_webhook_secret_123") =>
  new Request("https://bot.example.test/webhook", {
    method: "POST",
    headers: {
      "content-type": "application/json",
      "x-telegram-bot-api-secret-token": secret,
    },
    body: JSON.stringify(body),
  });

afterEach(() => vi.unstubAllGlobals());

describe("Telegram bot Worker", () => {
  it("rejects a webhook without the configured secret", async () => {
    const env = makeEnv(() => Promise.resolve(ok({})));
    expect((await handleRequest(webhook(update(), "wrong-secret-value"), env)).status).toBe(401);
  });

  it("rejects a headerless oversized webhook body with bounded reading", async () => {
    const env = makeEnv(() => Promise.resolve(ok({})));
    const response = await handleRequest(webhook({ payload: "x".repeat(512 * 1024) }), env);
    expect(response.status).toBe(413);
  });

  it("deduplicates completed updates before Telegram delivery", async () => {
    const calls: string[] = [];
    const env = makeEnv((request) => {
      const path = new URL(request.url).pathname;
      calls.push(path);
      if (path.endsWith("/auth/telegram/bot/session")) {
        return Promise.resolve(
          ok({
            accountId: crypto.randomUUID(),
            accessToken: "a".repeat(43),
            expiresAt: "2099-01-01",
            onboardingRequired: false,
          }),
        );
      }
      if (path.endsWith("/bot/updates/claim")) {
        return Promise.resolve(ok({ claimed: false, status: "completed" }));
      }
      throw new Error(`Unexpected path ${path}`);
    });
    const telegram = vi.fn();
    vi.stubGlobal("fetch", telegram);
    expect((await handleRequest(webhook(update()), env)).status).toBe(200);
    expect(calls).toEqual(["/api/v1/auth/telegram/bot/session", "/api/v1/bot/updates/claim"]);
    expect(telegram).not.toHaveBeenCalled();
  });

  it("runs one-question onboarding and completes the claimed update", async () => {
    const accountId = crypto.randomUUID();
    const apiCalls: string[] = [];
    const telegramPayloads: Array<Record<string, unknown>> = [];
    const env = makeEnv(async (request) => {
      const path = new URL(request.url).pathname;
      apiCalls.push(path);
      if (path.endsWith("/auth/telegram/bot/session")) {
        return ok({
          accountId,
          accessToken: "a".repeat(43),
          expiresAt: "2099-01-01",
          onboardingRequired: true,
        });
      }
      if (path.endsWith("/bot/updates/claim")) {
        return ok({ claimed: true, status: "processing", leaseToken: "l".repeat(43) });
      }
      if (path.endsWith("/bot/state/get")) return ok({ state: null });
      if (path.endsWith("/bot/state/set")) {
        const input = await request.json<Record<string, unknown>>();
        return ok({ state: { ...input, updatedAt: new Date().toISOString() } });
      }
      if (path.endsWith("/account/profile")) return ok({});
      if (path.endsWith("/bot/updates/complete")) return ok({ completed: true });
      throw new Error(`Unexpected path ${path}`);
    });
    vi.stubGlobal(
      "fetch",
      vi.fn((_url: string, init?: RequestInit) => {
        const body = typeof init?.body === "string" ? init.body : "{}";
        telegramPayloads.push(JSON.parse(body) as Record<string, unknown>);
        return Promise.resolve(Response.json({ ok: true, result: { message_id: 99 } }));
      }),
    );
    const response = await handleRequest(webhook(update()), env);
    expect(response.status).toBe(200);
    expect(apiCalls).toContain("/api/v1/account/profile");
    expect(apiCalls.at(-1)).toBe("/api/v1/bot/updates/complete");
    expect(telegramPayloads).toHaveLength(1);
    expect(telegramPayloads[0]?.text).toContain("kim deb chaqirsak");
    expect(telegramPayloads[0]?.reply_markup).toMatchObject({ force_reply: true });
  });

  it("keeps blocked file processing visibly unavailable", async () => {
    const accountId = crypto.randomUUID();
    const env = makeEnv(async (request) => {
      const path = new URL(request.url).pathname;
      if (path.endsWith("/auth/telegram/bot/session"))
        return ok({
          accountId,
          accessToken: "a".repeat(43),
          expiresAt: "2099-01-01",
          onboardingRequired: false,
        });
      if (path.endsWith("/bot/updates/claim"))
        return ok({ claimed: true, status: "processing", leaseToken: "l".repeat(43) });
      if (path.endsWith("/bot/state/get")) return ok({ state: null });
      if (path.endsWith("/bot/state/set")) {
        const input = await request.json<Record<string, unknown>>();
        return ok({ state: { ...input, updatedAt: new Date().toISOString() } });
      }
      if (path.endsWith("/bot/updates/complete")) return ok({ completed: true });
      throw new Error(`Unexpected path ${path}`);
    });
    const telegramPayloads: Array<Record<string, unknown>> = [];
    vi.stubGlobal(
      "fetch",
      vi.fn((_url: string, init?: RequestInit) => {
        const body = typeof init?.body === "string" ? init.body : "{}";
        telegramPayloads.push(JSON.parse(body) as Record<string, unknown>);
        return Promise.resolve(Response.json({ ok: true, result: { message_id: 100 } }));
      }),
    );
    const fileUpdate = update({
      text: undefined,
      document: { file_id: "file-1", file_name: "case.pdf" },
    });
    expect((await handleRequest(webhook(fileUpdate), env)).status).toBe(200);
    expect(telegramPayloads[0]?.text).toContain("private storage");
  });
});
