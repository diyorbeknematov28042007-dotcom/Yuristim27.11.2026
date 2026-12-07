import { constantTimeTextEqual } from "@yuristim/security";
type Env = {
  APP_ENV: string;
  TELEGRAM_BOT_TOKEN?: string;
  TELEGRAM_WEBHOOK_SECRET?: string;
  STAGING_SETUP_SECRET?: string;
};
export const stagingSetup = async (request: Request, env: Env): Promise<Response> => {
  const supplied = request.headers.get("x-yuristim-staging-setup");
  if (
    env.APP_ENV !== "staging" ||
    !env.STAGING_SETUP_SECRET ||
    env.STAGING_SETUP_SECRET.length < 32 ||
    !supplied ||
    !(await constantTimeTextEqual(supplied, env.STAGING_SETUP_SECRET))
  )
    return new Response("Not found", { status: 404 });
  if (request.method !== "POST") return new Response("Method not allowed", { status: 405 });
  const token = env.TELEGRAM_BOT_TOKEN;
  const secret = env.TELEGRAM_WEBHOOK_SECRET;
  if (!token || !secret)
    return Response.json({ error: "staging_bot_secrets_missing" }, { status: 503 });
  const call = async <T>(method: string, body: unknown = {}): Promise<T> => {
    const r = await fetch(`https://api.telegram.org/bot${token}/${method}`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(10000),
    });
    const json = await r.json<{ ok: boolean; result: T }>();
    if (!r.ok || !json.ok) throw new Error("telegram_request_failed");
    return json.result;
  };
  try {
    const me = await call<{ username: string; id: number }>("getMe");
    if (me.username.toLowerCase() !== "yuristim_webbot")
      return Response.json(
        { error: "unexpected_bot_identity", username: me.username },
        { status: 409 },
      );
    const current = await call<{ url: string; pending_update_count: number }>("getWebhookInfo");
    const target = "https://yuristim-bot-v3-staging.diyorbeknematov28042007.workers.dev/webhook";
    if (current.url && current.url !== target)
      return Response.json(
        { error: "existing_non_staging_webhook", changed: false },
        { status: 409 },
      );
    if (new URL(request.url).searchParams.get("configure") !== "true")
      return Response.json(
        {
          username: me.username,
          identityVerified: true,
          webhookMatches: current.url === target,
          pendingUpdates: current.pending_update_count,
        },
        { headers: { "cache-control": "no-store" } },
      );
    await call("setMyCommands", {
      commands: [
        { command: "start", description: "Yuristimni boshlash" },
        { command: "menu", description: "Asosiy menyu" },
        { command: "new", description: "Yangi AI suhbati" },
        { command: "balance", description: "Kredit balansi" },
        { command: "profile", description: "Profil va tarif" },
        { command: "help", description: "Yordam" },
        { command: "cancel", description: "Amalni bekor qilish" },
      ],
    });
    await call("setWebhook", {
      url: target,
      secret_token: secret,
      allowed_updates: ["message", "callback_query"],
      max_connections: 20,
      drop_pending_updates: false,
    });
    const verified = await call<{ url: string; pending_update_count: number }>("getWebhookInfo");
    return Response.json(
      {
        username: me.username,
        identityVerified: true,
        webhookMatches: verified.url === target,
        pendingUpdates: verified.pending_update_count,
        commandsConfigured: true,
      },
      { headers: { "cache-control": "no-store" } },
    );
  } catch {
    return Response.json({ error: "staging_telegram_check_failed" }, { status: 503 });
  }
};
