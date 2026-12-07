import {
  D1AccountRepository,
  D1BotRepository,
  type SessionPlatform,
  type AccountRecord,
} from "@yuristim/database";
import { AppError } from "@yuristim/errors";
import {
  clearCookie,
  constantTimeTextEqual,
  csrfCookieName,
  decryptJson,
  encryptJson,
  enforceCsrf,
  parseCookieHeader,
  enforceRateLimit,
  hmac,
  loginStateCookieName,
  randomToken,
  secureCookie,
  sessionCookieName,
  sha256Hex,
  toHex,
  type TelegramIdentity,
} from "@yuristim/security";
import type { Context } from "hono";
import type { AppBindings } from "../types";

export const repositoryFor = (context: Context<AppBindings>): D1AccountRepository => {
  const config = context.get("config");
  if (config === undefined) throw new AppError("SERVICE_UNAVAILABLE", "Configuration unavailable");
  return new D1AccountRepository(context.env.DB, {
    timeoutMs: config.REQUEST_TIMEOUT_MS,
    signal: context.req.raw.signal,
  });
};

export const requireSecret = (value: string | undefined, name: string): string => {
  if (value === undefined || value.length < 8) {
    throw new AppError("SERVICE_UNAVAILABLE", `${name} is not configured`);
  }
  return value;
};

export const enforceAuthRateLimit = async (
  context: Context<AppBindings>,
  scope: string,
  maximum: number,
  windowSeconds: number,
  keyMaterial?: string,
): Promise<void> => {
  const rateLimitKey = keyMaterial ?? context.req.header("cf-connecting-ip") ?? "unavailable";
  const privacyKey = requireSecret(
    context.env.AUTH_ENCRYPTION_KEY,
    "Authentication encryption key",
  );
  const decision = await repositoryFor(context).checkRateLimit({
    keyHash: toHex(await hmac("SHA-256", privacyKey, rateLimitKey)),
    scope,
    nowSeconds: Math.floor(Date.now() / 1_000),
    windowSeconds,
    maximum,
  });
  enforceRateLimit(decision);
};

export const publicAccount = (account: AccountRecord) => ({
  id: account.id,
  displayName: account.displayName,
  telegramDisplayName: account.telegramDisplayName,
  telegramUsername: account.telegramUsername,
  status: account.status,
  onboardingCompleted: account.onboardingCompleted,
  settings: {
    locale: account.locale,
    notificationsEnabled: account.notificationsEnabled,
    securityAlertsEnabled: account.securityAlertsEnabled,
  },
  createdAt: account.createdAt,
});

export const resumeNativeSession = async (
  context: Context<AppBindings>,
  identity: TelegramIdentity,
) => {
  const cookies = parseCookieHeader(context.req.header("cookie"));
  const token = cookies.get(sessionCookieName);
  if (!token) return null;
  const repository = repositoryFor(context);
  const now = new Date().toISOString();
  const session = await repository.findSessionByTokenHash(await sha256Hex(token), now);
  if (session?.platform !== "mini_app") return null;
  const account = await repository.findAccountByTelegramUserId(identity.telegramUserId);
  if (!account || account.id !== session.accountId) return null;
  if (["suspended", "banned", "deletion_pending", "deleted"].includes(account.status))
    throw new AppError("FORBIDDEN", "Account is not active");
  const csrf = cookies.get(csrfCookieName);
  await enforceCsrf({
    cookieToken: csrf,
    headerToken: context.req.header("x-csrf-token"),
    expectedHash: session.csrfHash,
  });
  await repository.touchSession(session.id, now);
  // No new credential/grant: signed same-account context + the same active session + CSRF.
  return {
    accountId: account.id,
    onboardingRequired: !account.onboardingCompleted,
    expiresAt: session.expiresAt,
    csrfToken: csrf,
    account: publicAccount(account),
    resumed: true,
  };
};

export type CreatedSession = {
  account: ReturnType<typeof publicAccount>;
  accountId: string;
  sessionId: string;
  sessionToken: string;
  csrfToken: string | null;
  expiresAt: string;
  onboardingCompleted: boolean;
};

export const createIdentitySession = async (
  context: Context<AppBindings>,
  input: {
    identity: TelegramIdentity;
    platform: SessionPlatform;
    deviceId?: string;
    deviceName?: string;
    replaySource: "mini_app" | "web_oidc" | "bot_adapter" | "recovery";
    botChatId?: string;
  },
): Promise<CreatedSession> => {
  const config = context.get("config");
  if (config === undefined) throw new AppError("SERVICE_UNAVAILABLE", "Configuration unavailable");
  const repository = repositoryFor(context);
  const now = new Date();
  const nowIso = now.toISOString();
  await repository.consumeReplayNonce({
    nonceHash: await sha256Hex(input.identity.replayKey),
    source: input.replaySource,
    expiresAt: new Date(now.getTime() + config.TELEGRAM_AUTH_MAX_AGE_SECONDS * 2_000).toISOString(),
  });
  const account = await repository.upsertTelegramAccount({
    telegramUserId: input.identity.telegramUserId,
    ...(input.identity.username === undefined ? {} : { username: input.identity.username }),
    ...(input.identity.displayName === undefined
      ? {}
      : { telegramDisplayName: input.identity.displayName }),
    ...(input.identity.languageCode === undefined
      ? {}
      : { languageCode: input.identity.languageCode }),
    now: nowIso,
  });
  if (["suspended", "banned", "deletion_pending", "deleted"].includes(account.status))
    throw new AppError("FORBIDDEN", "Account is not active");
  if (
    context.env.OWNER_TELEGRAM_ID !== undefined &&
    context.env.OWNER_TELEGRAM_ID === input.identity.telegramUserId
  ) {
    await repository.bootstrapOwnerRole(account.id, context.get("requestId"));
  }

  const expiresAt = new Date(now.getTime() + config.SESSION_TTL_SECONDS * 1_000).toISOString();
  if (input.platform === "bot" && input.botChatId !== undefined) {
    const botRepository = new D1BotRepository(context.env.DB, {
      timeoutMs: config.REQUEST_TIMEOUT_MS,
      signal: context.req.raw.signal,
    });
    const stored = await botRepository.getSessionCredential(account.id, input.botChatId, nowIso);
    if (stored !== null) {
      try {
        const credential = await decryptJson<{ sessionToken: string }>(
          stored.tokenCiphertext,
          requireSecret(context.env.AUTH_ENCRYPTION_KEY, "Authentication encryption key"),
        );
        if (
          await constantTimeTextEqual(await sha256Hex(credential.sessionToken), stored.tokenHash)
        ) {
          await repository.touchSession(stored.sessionId, nowIso, expiresAt);
          await botRepository.saveSessionCredential({
            accountId: account.id,
            chatId: input.botChatId,
            sessionId: stored.sessionId,
            tokenCiphertext: stored.tokenCiphertext,
            expiresAt,
            now: nowIso,
          });
          return {
            account: publicAccount(account),
            accountId: account.id,
            sessionId: stored.sessionId,
            sessionToken: credential.sessionToken,
            csrfToken: null,
            expiresAt,
            onboardingCompleted: account.onboardingCompleted,
          };
        }
      } catch {
        // Key rotation or a stale encrypted credential creates a fresh opaque session below.
      }
    }
  }

  const sessionToken = randomToken();
  const csrfToken = input.platform === "bot" ? null : randomToken();
  const userAgent = context.req.header("user-agent");
  const ip = context.req.header("cf-connecting-ip");
  const privacyKey = requireSecret(
    context.env.AUTH_ENCRYPTION_KEY,
    "Authentication encryption key",
  );
  const sessionId = await repository.createSession({
    accountId: account.id,
    tokenHash: await sha256Hex(sessionToken),
    csrfHash: csrfToken === null ? null : await sha256Hex(csrfToken),
    platform: input.platform,
    ...(input.deviceId === undefined ? {} : { deviceId: input.deviceId }),
    ...(input.deviceName === undefined ? {} : { deviceName: input.deviceName }),
    ...(userAgent === undefined
      ? {}
      : { userAgentHash: toHex(await hmac("SHA-256", privacyKey, userAgent)) }),
    ...(ip === undefined ? {} : { ipHash: toHex(await hmac("SHA-256", privacyKey, ip)) }),
    expiresAt,
    now: nowIso,
  });
  await repository.recordSecurityEvent({
    accountId: account.id,
    sessionId,
    eventType: "new_device_session",
    requestId: context.get("requestId"),
    metadata: { platform: input.platform },
  });
  if (input.platform === "bot" && input.botChatId !== undefined) {
    const botRepository = new D1BotRepository(context.env.DB, {
      timeoutMs: config.REQUEST_TIMEOUT_MS,
      signal: context.req.raw.signal,
    });
    await botRepository.saveSessionCredential({
      accountId: account.id,
      chatId: input.botChatId,
      sessionId,
      tokenCiphertext: await encryptJson(
        { sessionToken },
        requireSecret(context.env.AUTH_ENCRYPTION_KEY, "Authentication encryption key"),
      ),
      expiresAt,
      now: nowIso,
    });
  }
  return {
    account: publicAccount(account),
    accountId: account.id,
    sessionId,
    sessionToken,
    csrfToken,
    expiresAt,
    onboardingCompleted: account.onboardingCompleted,
  };
};

export const attachBrowserSessionCookies = (
  context: Context<AppBindings>,
  session: CreatedSession,
): void => {
  const config = context.get("config");
  if (config === undefined || session.csrfToken === null) {
    throw new AppError("SERVICE_UNAVAILABLE", "Session configuration unavailable");
  }
  context.header(
    "set-cookie",
    secureCookie(sessionCookieName, session.sessionToken, {
      httpOnly: true,
      maxAgeSeconds: config.SESSION_TTL_SECONDS,
    }),
    { append: true },
  );
  context.header(
    "set-cookie",
    secureCookie(csrfCookieName, session.csrfToken, {
      httpOnly: false,
      maxAgeSeconds: config.SESSION_TTL_SECONDS,
    }),
    { append: true },
  );
};

export const clearAuthenticationCookies = (context: Context<AppBindings>): void => {
  context.header("set-cookie", clearCookie(sessionCookieName, true), { append: true });
  context.header("set-cookie", clearCookie(csrfCookieName, false), { append: true });
  context.header("set-cookie", clearCookie(loginStateCookieName, true), { append: true });
};
