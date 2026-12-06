import { successResponse } from "@yuristim/contracts";
import { D1BotRepository, type BotChatState } from "@yuristim/database";
import { AppError } from "@yuristim/errors";
import { enforceRateLimit, randomToken, sha256Hex } from "@yuristim/security";
import { Hono } from "hono";
import { z } from "zod";
import { parseAndVerifyBotBody } from "./auth";
import { repositoryFor } from "../services/auth";
import type { AppBindings } from "../types";

const identity = z.object({
  nonce: z.uuid(),
  accountId: z.uuid(),
  chatId: z
    .string()
    .regex(/^[1-9]\d{0,15}$/u)
    .refine((value) => Number.isSafeInteger(Number(value))),
});

const claimSchema = identity.extend({
  updateId: z.number().int().positive().max(Number.MAX_SAFE_INTEGER),
  telegramUserId: z
    .string()
    .regex(/^[1-9]\d{0,15}$/u)
    .refine((value) => Number.isSafeInteger(Number(value))),
  eventType: z.enum(["message", "callback_query"]),
});

const leaseSchema = identity.extend({
  updateId: z.number().int().positive().max(Number.MAX_SAFE_INTEGER),
  leaseToken: z.string().min(32).max(128),
});

const failureSchema = leaseSchema.extend({ errorCode: z.string().min(1).max(64) });

const stateSchema = identity.extend({
  locale: z.enum(["uz", "ru", "en"]),
  activeModel: z.enum(["Lite", "Pro"]),
  activeConversationId: z.uuid().nullable(),
  pendingAction: z.enum(["onboarding_name"]).nullable(),
  lastUserMessageId: z.uuid().nullable(),
  lastRunId: z.uuid().nullable(),
});

export const botRoutes = new Hono<AppBindings>();

const repository = (context: Parameters<typeof repositoryFor>[0]): D1BotRepository => {
  const config = context.get("config");
  if (config === undefined) throw new AppError("SERVICE_UNAVAILABLE", "Configuration unavailable");
  return new D1BotRepository(context.env.DB, {
    timeoutMs: config.REQUEST_TIMEOUT_MS,
    signal: context.req.raw.signal,
  });
};

const verify = async <T>(
  context: Parameters<typeof repositoryFor>[0],
  schema: z.ZodType<T>,
): Promise<T> => {
  const { input, replayKey } = await parseAndVerifyBotBody(context, schema);
  await repositoryFor(context).consumeReplayNonce({
    nonceHash: await sha256Hex(replayKey),
    source: "bot_adapter",
    expiresAt: new Date(Date.now() + 120_000).toISOString(),
  });
  return input;
};

const enforceUserRate = async (
  context: Parameters<typeof repositoryFor>[0],
  accountId: string,
): Promise<void> => {
  const now = Math.floor(Date.now() / 1_000);
  enforceRateLimit(
    await repositoryFor(context).checkRateLimit({
      keyHash: await sha256Hex(`bot:${accountId}`),
      scope: "telegram_bot_updates",
      nowSeconds: now,
      windowSeconds: 60,
      maximum: 40,
    }),
  );
};

botRoutes.post("/updates/claim", async (context) => {
  const input = await verify(context, claimSchema);
  await enforceUserRate(context, input.accountId);
  const leaseToken = randomToken();
  const now = new Date();
  const result = await repository(context).claimUpdate({
    updateId: input.updateId,
    accountId: input.accountId,
    telegramUserId: input.telegramUserId,
    chatId: input.chatId,
    eventType: input.eventType,
    leaseTokenHash: await sha256Hex(leaseToken),
    now: now.toISOString(),
    leaseExpiresAt: new Date(now.getTime() + 60_000).toISOString(),
  });
  return context.json(
    successResponse(
      { ...result, ...(result.claimed ? { leaseToken } : {}) },
      context.get("requestId"),
    ),
  );
});

botRoutes.post("/updates/complete", async (context) => {
  const input = await verify(context, leaseSchema);
  await repository(context).completeUpdate({
    updateId: input.updateId,
    accountId: input.accountId,
    leaseTokenHash: await sha256Hex(input.leaseToken),
    now: new Date().toISOString(),
  });
  return context.json(successResponse({ completed: true }, context.get("requestId")));
});

botRoutes.post("/updates/fail", async (context) => {
  const input = await verify(context, failureSchema);
  await repository(context).failUpdate({
    updateId: input.updateId,
    accountId: input.accountId,
    leaseTokenHash: await sha256Hex(input.leaseToken),
    errorCode: input.errorCode,
    now: new Date().toISOString(),
  });
  return context.json(successResponse({ failed: true }, context.get("requestId")));
});

botRoutes.post("/state/get", async (context) => {
  const input = await verify(context, identity);
  const state = await repository(context).getState(input.accountId, input.chatId);
  return context.json(successResponse({ state }, context.get("requestId")));
});

botRoutes.post("/state/set", async (context) => {
  const input = await verify(context, stateSchema);
  const state: BotChatState = {
    accountId: input.accountId,
    chatId: input.chatId,
    locale: input.locale,
    activeModel: input.activeModel,
    activeConversationId: input.activeConversationId,
    pendingAction: input.pendingAction,
    lastUserMessageId: input.lastUserMessageId,
    lastRunId: input.lastRunId,
    updatedAt: new Date().toISOString(),
  };
  return context.json(
    successResponse(
      { state: await repository(context).saveState(state) },
      context.get("requestId"),
    ),
  );
});
