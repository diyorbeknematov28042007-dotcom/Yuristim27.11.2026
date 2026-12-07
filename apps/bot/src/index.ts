import { stagingSetup } from "./staging-setup";
import { parseTelegramUpdate } from "@yuristim/bot";
import { constantTimeTextEqual } from "@yuristim/security";
import { BackendClient } from "./api";
import { handleEvent, initialState } from "./handlers";
import { TelegramClient } from "./telegram";

type Secrets = {
  STAGING_SETUP_SECRET?: string;
  TELEGRAM_BOT_TOKEN?: string;
  TELEGRAM_WEBHOOK_SECRET?: string;
  BOT_ADAPTER_SECRET?: string;
  BOT_USERNAME?: string;
  TELEGRAM_API_BASE_URL?: string;
};

type GeneratedBotBindings = {
  APP_ENV: string;
  MINI_APP_URL: string;
  BOT_DEFAULT_MAX_CREDITS: string;
  API: Fetcher;
};

export type BotEnv = GeneratedBotBindings & Secrets;

const verifyWebhook = async (request: Request, env: BotEnv): Promise<boolean> => {
  const expected = env.TELEGRAM_WEBHOOK_SECRET;
  const supplied = request.headers.get("x-telegram-bot-api-secret-token");
  if (expected === undefined || expected.length < 16 || supplied === null) return false;
  return constantTimeTextEqual(supplied, expected);
};

const readBoundedBody = async (request: Request, maximumBytes: number): Promise<Uint8Array> => {
  if (request.body === null) return new Uint8Array();
  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let size = 0;
  try {
    while (true) {
      const next = await reader.read();
      if (next.done) break;
      size += next.value.byteLength;
      if (size > maximumBytes) {
        await reader.cancel("payload_too_large");
        throw new RangeError("Payload too large");
      }
      chunks.push(next.value);
    }
  } finally {
    reader.releaseLock();
  }
  const result = new Uint8Array(size);
  let offset = 0;
  for (const chunk of chunks) {
    result.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return result;
};

const webhook = async (request: Request, env: BotEnv): Promise<Response> => {
  if (!(await verifyWebhook(request, env))) return new Response("Unauthorized", { status: 401 });
  const contentLength = Number(request.headers.get("content-length") ?? "0");
  if (contentLength > 512 * 1024) return new Response("Payload too large", { status: 413 });
  let body: Uint8Array;
  try {
    body = await readBoundedBody(request, 512 * 1024);
  } catch (error) {
    if (error instanceof RangeError) return new Response("Payload too large", { status: 413 });
    throw error;
  }
  let value: unknown;
  try {
    value = JSON.parse(new TextDecoder().decode(body));
  } catch {
    return new Response("Invalid JSON", { status: 400 });
  }
  const event = parseTelegramUpdate(value);
  if (event === null || String(event.user.id) !== event.chatId) return new Response("OK");

  const backend = new BackendClient(env);
  const telegram = new TelegramClient(env);
  let accountId: string | null = null;
  let leaseToken: string | null = null;
  try {
    const session = await backend.session(event.user, event.chatId);
    accountId = session.accountId;
    const claim = await backend.claim({
      updateId: event.updateId,
      accountId: session.accountId,
      telegramUserId: String(event.user.id),
      chatId: event.chatId,
      eventType: event.type,
    });
    if (!claim.claimed) {
      return new Response(claim.status === "completed" ? "OK" : "Busy", {
        status: claim.status === "completed" ? 200 : 503,
      });
    }
    if (claim.leaseToken === undefined) throw new Error("Missing update lease");
    leaseToken = claim.leaseToken;
    const state = initialState(
      session,
      event,
      await backend.state(session.accountId, event.chatId),
    );
    await backend.setState(state);
    await handleEvent({ event, session, state, backend, telegram, env });
    await backend.complete(event.updateId, session.accountId, event.chatId, leaseToken);
    return new Response("OK");
  } catch (error) {
    const errorCode =
      error instanceof Error && /^[A-Z0-9_]{1,64}$/u.test(error.name)
        ? error.name
        : "BOT_UPDATE_FAILED";
    if (accountId !== null && leaseToken !== null) {
      await backend
        .fail(event.updateId, accountId, event.chatId, leaseToken, errorCode)
        .catch(() => undefined);
    }
    console.error(
      JSON.stringify({
        message: "telegram_bot_update_failed",
        updateId: event.updateId,
        errorCategory: error instanceof Error ? error.constructor.name : "UnknownError",
      }),
    );
    return new Response("Retry", { status: 503 });
  }
};

export const handleRequest = async (request: Request, env: BotEnv): Promise<Response> => {
  const path = new URL(request.url).pathname;
  if (path === "/__staging/telegram") return stagingSetup(request, env);
  if (path === "/health" && request.method === "GET") {
    return Response.json({ status: "ok", service: "yuristim-bot-v3-staging" });
  }
  if (path !== "/webhook") return new Response("Not found", { status: 404 });
  if (request.method !== "POST") return new Response("Method not allowed", { status: 405 });
  return webhook(request, env);
};

export default {
  fetch: handleRequest,
} satisfies ExportedHandler<BotEnv>;
