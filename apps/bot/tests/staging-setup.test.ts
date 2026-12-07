import { afterEach, describe, expect, it, vi } from "vitest";
import { stagingSetup } from "../src/staging-setup";
const key = "synthetic-staging-setup-authorization-only";
const env = {
  APP_ENV: "staging",
  STAGING_SETUP_SECRET: key,
  TELEGRAM_BOT_TOKEN: "synthetic-token-that-never-reaches-a-provider",
  TELEGRAM_WEBHOOK_SECRET: "synthetic-webhook-secret",
};
const request = () =>
  new Request("https://bot.test/__staging/telegram?configure=true", {
    method: "POST",
    headers: { "x-yuristim-staging-setup": key },
  });
afterEach(() => vi.unstubAllGlobals());
describe("staging Telegram setup boundary", () => {
  it("denies absent credentials and production environments before external calls", async () => {
    const fetch = vi.fn();
    vi.stubGlobal("fetch", fetch);
    expect((await stagingSetup(new Request("https://bot.test"), env)).status).toBe(404);
    const wrong = request();
    wrong.headers.set("x-yuristim-staging-setup", "wrong-but-nonempty-authorization");
    expect((await stagingSetup(wrong, env)).status).toBe(404);
    expect((await stagingSetup(request(), { ...env, APP_ENV: "production" })).status).toBe(404);
    expect(fetch).not.toHaveBeenCalled();
  });
  it("refuses another bot identity before webhook mutation", async () => {
    const fetch = vi
      .fn()
      .mockResolvedValue(Response.json({ ok: true, result: { username: "other_bot" } }));
    vi.stubGlobal("fetch", fetch);
    expect((await stagingSetup(request(), env)).status).toBe(409);
    expect(fetch).toHaveBeenCalledTimes(1);
  });
  it("preserves a non-staging webhook", async () => {
    const fetch = vi
      .fn()
      .mockResolvedValueOnce(Response.json({ ok: true, result: { username: "yuristim_webbot" } }))
      .mockResolvedValueOnce(
        Response.json({ ok: true, result: { url: "https://production.test/webhook" } }),
      );
    vi.stubGlobal("fetch", fetch);
    expect((await stagingSetup(request(), env)).status).toBe(409);
    expect(fetch).toHaveBeenCalledTimes(2);
  });
  it("writes only the fixed staging webhook without dropping pending updates", async () => {
    const responses = [
      { username: "yuristim_webbot" },
      { url: "" },
      true,
      true,
      {
        url: "https://yuristim-bot-v3-staging.diyorbeknematov28042007.workers.dev/webhook",
        pending_update_count: 0,
      },
    ];
    const fetch = vi
      .fn()
      .mockImplementation(() =>
        Promise.resolve(Response.json({ ok: true, result: responses.shift() })),
      );
    vi.stubGlobal("fetch", fetch);
    const r = await stagingSetup(request(), env);
    expect(r.status).toBe(200);
    expect(await r.json()).toMatchObject({ webhookMatches: true, commandsConfigured: true });
    const input = fetch.mock.calls[3]?.[1] as RequestInit;
    expect(JSON.parse(input.body as string)).toMatchObject({
      drop_pending_updates: false,
      url: "https://yuristim-bot-v3-staging.diyorbeknematov28042007.workers.dev/webhook",
    });
  });
});
