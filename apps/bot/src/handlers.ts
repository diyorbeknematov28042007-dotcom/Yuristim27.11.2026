import {
  commandOf,
  localeFromLanguage,
  splitTelegramText,
  startAppPath,
  text,
  type BotEvent,
  type Locale,
  type Model,
} from "@yuristim/bot";
import { BackendError, type BackendClient, type BotSession, type BotState } from "./api";
import type { TelegramClient } from "./telegram";

type HandlerEnv = {
  MINI_APP_URL: string;
  BOT_USERNAME?: string;
  BOT_DEFAULT_MAX_CREDITS: string;
};

type Context = {
  event: BotEvent;
  session: BotSession;
  state: BotState;
  backend: BackendClient;
  telegram: TelegramClient;
  env: HandlerEnv;
};

const labels = {
  uz: {
    ai: "Yuristim AI",
    lawyers: "Yurist topish",
    research: "Yuridik izlanish",
    services: "Xizmatlar",
    balance: "Balans",
    profile: "Profil",
    help: "Yordam",
    open: "Mini App’da ochish",
  },
  ru: {
    ai: "Yuristim AI",
    lawyers: "Найти юриста",
    research: "Юридическое исследование",
    services: "Сервисы",
    balance: "Баланс",
    profile: "Профиль",
    help: "Помощь",
    open: "Открыть Mini App",
  },
  en: {
    ai: "Yuristim AI",
    lawyers: "Find a lawyer",
    research: "Legal research",
    services: "Services",
    balance: "Balance",
    profile: "Profile",
    help: "Help",
    open: "Open Mini App",
  },
} as const;

const directButton = (
  env: HandlerEnv,
  locale: Locale,
  parameter: "ai" | "lawyers" | "research" | "services" | "profile",
): Record<string, unknown> => {
  const username = env.BOT_USERNAME?.replace(/^@/u, "");
  if (username !== undefined && /^[A-Za-z0-9_]{5,32}$/u.test(username)) {
    return { text: labels[locale].open, url: `https://t.me/${username}?startapp=${parameter}` };
  }
  return {
    text: labels[locale].open,
    web_app: { url: new URL(startAppPath(parameter), env.MINI_APP_URL).toString() },
  };
};

const mainMenu = (env: HandlerEnv, locale: Locale): Record<string, unknown> => ({
  inline_keyboard: [
    [
      { text: labels[locale].ai, callback_data: "menu:ai" },
      { ...directButton(env, locale, "lawyers"), text: labels[locale].lawyers },
    ],
    [
      { ...directButton(env, locale, "research"), text: labels[locale].research },
      { ...directButton(env, locale, "services"), text: labels[locale].services },
    ],
    [
      { text: labels[locale].balance, callback_data: "menu:balance" },
      { text: labels[locale].profile, callback_data: "menu:profile" },
    ],
    [
      { text: "Lite", callback_data: "model:Lite" },
      { text: "Pro", callback_data: "model:Pro" },
    ],
    [
      { text: "O‘zbekcha", callback_data: "lang:uz" },
      { text: "Русский", callback_data: "lang:ru" },
      { text: "English", callback_data: "lang:en" },
    ],
  ],
});

const replyMenu = (locale: Locale): Record<string, unknown> => ({
  keyboard: [
    [{ text: labels[locale].ai }, { text: labels[locale].balance }],
    [{ text: labels[locale].profile }, { text: labels[locale].help }],
  ],
  resize_keyboard: true,
  is_persistent: true,
});

const defaultState = (session: BotSession, chatId: string, locale: Locale): BotState => ({
  accountId: session.accountId,
  chatId,
  locale,
  activeModel: "Lite",
  activeConversationId: null,
  pendingAction: null,
  lastUserMessageId: null,
  lastRunId: null,
  updatedAt: new Date().toISOString(),
});

export const initialState = (
  session: BotSession,
  event: BotEvent,
  existing: BotState | null,
): BotState =>
  existing ?? defaultState(session, event.chatId, localeFromLanguage(event.user.language_code));

const save = async (context: Context, patch: Partial<BotState>): Promise<void> => {
  context.state = await context.backend.setState({
    ...context.state,
    ...patch,
    accountId: context.session.accountId,
    chatId: context.event.chatId,
    updatedAt: new Date().toISOString(),
  });
};

const showMenu = (context: Context): Promise<unknown> =>
  context.telegram.sendMessage(
    context.event.chatId,
    text(context.state.locale, "menu"),
    mainMenu(context.env, context.state.locale),
  );

const balance = async (context: Context): Promise<void> => {
  const result = await context.backend.request<{
    availableCredits: number;
    reservedMicrocredits: number;
  }>(context.session.accessToken, "/api/v1/financial/balance");
  await context.telegram.sendMessage(
    context.event.chatId,
    text(context.state.locale, "balance", {
      credits: result.availableCredits.toLocaleString("en-US"),
      reserved: (result.reservedMicrocredits / 1_000_000).toLocaleString("en-US"),
    }),
  );
};

const profile = async (context: Context): Promise<void> => {
  const [account, subscription] = await Promise.all([
    context.backend.request<{
      displayName: string | null;
      telegramDisplayName: string | null;
      status: string;
      settings: { locale: Locale };
    }>(context.session.accessToken, "/api/v1/account"),
    context.backend.request<{ status?: string }>(
      context.session.accessToken,
      "/api/v1/financial/subscription",
    ),
  ]);
  await context.telegram.sendMessage(
    context.event.chatId,
    text(context.state.locale, "profile", {
      name: account.displayName ?? account.telegramDisplayName ?? "Yuristim user",
      locale: account.settings.locale,
      plan: subscription.status === "active" ? "Pro" : "Free",
      status: account.status,
    }),
    { inline_keyboard: [[directButton(context.env, context.state.locale, "profile")]] },
  );
};

const createConversation = async (context: Context, model = context.state.activeModel) => {
  const conversation = await context.backend.request<{ id: string }>(
    context.session.accessToken,
    "/api/v1/ai/conversations",
    {
      method: "POST",
      body: JSON.stringify({ model, title: "Telegram", temporary: false, memoryEnabled: false }),
    },
  );
  await save(context, {
    activeModel: model,
    activeConversationId: conversation.id,
    lastRunId: null,
    lastUserMessageId: null,
  });
  return conversation.id;
};

type SseResult = {
  content: string;
  runId: string | null;
  requestMessageId: string | null;
  chargedMicrocredits: number;
  citations: Array<Record<string, unknown>>;
};

const parseSse = async (
  response: Response,
  onRun: (runId: string, requestMessageId: string | null) => Promise<void>,
): Promise<SseResult> => {
  if (!response.ok || response.body === null)
    throw new BackendError("SERVICE_UNAVAILABLE", response.status, "AI stream unavailable");
  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  let content = "";
  let runId: string | null = null;
  let requestMessageId: string | null = null;
  let chargedMicrocredits = 0;
  let citations: Array<Record<string, unknown>> = [];
  while (true) {
    const chunk = await reader.read();
    buffer += decoder.decode(chunk.value, { stream: !chunk.done });
    const frames = buffer.split(/\r?\n\r?\n/u);
    buffer = frames.pop() ?? "";
    for (const frame of frames) {
      const event = frame
        .split(/\r?\n/u)
        .find((line) => line.startsWith("event:"))
        ?.slice(6)
        .trim();
      const raw = frame
        .split(/\r?\n/u)
        .filter((line) => line.startsWith("data:"))[0]
        ?.slice(5)
        .trim();
      if (raw === undefined) continue;
      const data = JSON.parse(raw) as Record<string, unknown>;
      if (event === "run" && typeof data.runId === "string") {
        runId = data.runId;
        requestMessageId = typeof data.requestMessageId === "string" ? data.requestMessageId : null;
        await onRun(runId, requestMessageId);
      } else if (event === "delta" && typeof data.text === "string") {
        content += data.text;
      } else if (event === "completed") {
        chargedMicrocredits =
          typeof data.chargedMicrocredits === "number" ? data.chargedMicrocredits : 0;
        citations = Array.isArray(data.citations)
          ? (data.citations as Array<Record<string, unknown>>)
          : [];
      } else if (event === "error") {
        throw new BackendError(
          typeof data.code === "string" ? data.code : "SERVICE_UNAVAILABLE",
          503,
          typeof data.message === "string" ? data.message : "AI stream failed",
        );
      }
    }
    if (chunk.done) break;
  }
  return { content, runId, requestMessageId, chargedMicrocredits, citations };
};

const citationText = (citations: Array<Record<string, unknown>>): string => {
  if (citations.length === 0) return "";
  const lines = citations.slice(0, 5).map((citation, index) => {
    const title =
      typeof citation.documentTitle === "string" ? citation.documentTitle : "Rasmiy manba";
    const provision = typeof citation.provision === "string" ? ` — ${citation.provision}` : "";
    const url = typeof citation.canonicalUrl === "string" ? `\n${citation.canonicalUrl}` : "";
    return `${index + 1}. ${title}${provision}${url}`;
  });
  return `\n\nManbalar:\n${lines.join("\n")}`;
};

const sendLong = async (
  context: Context,
  value: string,
  firstMarkup?: Record<string, unknown>,
): Promise<void> => {
  const chunks = splitTelegramText(value);
  for (const [index, chunk] of chunks.entries()) {
    await context.telegram.sendMessage(
      context.event.chatId,
      chunk,
      index === 0 ? firstMarkup : undefined,
    );
  }
};

const explainUnavailable = async (context: Context, error: unknown): Promise<void> => {
  const reason =
    error instanceof BackendError
      ? error.code.toLowerCase().replaceAll("_", " ")
      : "service unavailable";
  await context.telegram.sendMessage(
    context.event.chatId,
    text(context.state.locale, "unavailable", { reason }),
    { inline_keyboard: [[directButton(context.env, context.state.locale, "ai")]] },
  );
};

const askAi = async (context: Context, question: string): Promise<void> => {
  try {
    const models = await context.backend.request<{
      models: Array<{ name: Model; available: boolean }>;
    }>(context.session.accessToken, "/api/v1/ai/models");
    const selected = models.models.find((model) => model.name === context.state.activeModel);
    if (selected?.available !== true)
      throw new BackendError("AI_PREREQUISITES_UNAVAILABLE", 503, "AI unavailable");
    const conversationId =
      context.state.activeConversationId ?? (await createConversation(context));
    await context.telegram.sendTyping(context.event.chatId);
    const placeholder = await context.telegram.sendMessage(
      context.event.chatId,
      text(context.state.locale, "working"),
    );
    const maxCredits = Number(context.env.BOT_DEFAULT_MAX_CREDITS);
    const response = await context.backend.stream(
      context.session.accessToken,
      conversationId,
      question,
      Math.round((Number.isFinite(maxCredits) && maxCredits > 0 ? maxCredits : 200) * 1_000_000),
      `telegram-update-${context.event.updateId}`,
    );
    if (!response.ok || response.body === null) {
      await context.backend.read(response);
      throw new BackendError("SERVICE_UNAVAILABLE", response.status, "AI stream unavailable");
    }
    const result = await parseSse(response, async (runId, requestMessageId) => {
      await save(context, { lastRunId: runId, lastUserMessageId: requestMessageId });
      await context.telegram.editMessage(
        context.event.chatId,
        placeholder.message_id,
        text(context.state.locale, "working"),
        { inline_keyboard: [[{ text: "Stop", callback_data: `ai:stop:${runId}` }]] },
      );
    });
    const answer = `${result.content}${citationText(result.citations)}\n\n${text(context.state.locale, "legalNotice")}`;
    const chunks = splitTelegramText(answer || text(context.state.locale, "retry"));
    const regenerate =
      result.requestMessageId === null
        ? undefined
        : {
            inline_keyboard: [
              [
                { text: "Regenerate", callback_data: `ai:regen:${result.requestMessageId}` },
                directButton(context.env, context.state.locale, "ai"),
              ],
            ],
          };
    await context.telegram.editMessage(
      context.event.chatId,
      placeholder.message_id,
      chunks[0]!,
      regenerate,
    );
    for (const chunk of chunks.slice(1))
      await context.telegram.sendMessage(context.event.chatId, chunk);
    await save(context, {
      lastRunId: null,
      lastUserMessageId: result.requestMessageId,
    });
  } catch (error) {
    await explainUnavailable(context, error);
  }
};

const regenerate = async (context: Context, messageId: string): Promise<void> => {
  if (context.state.activeConversationId === null) {
    await context.telegram.sendMessage(context.event.chatId, text(context.state.locale, "retry"));
    return;
  }
  await context.telegram.sendMessage(
    context.event.chatId,
    text(context.state.locale, "regenerating"),
  );
  try {
    const maxCredits = Number(context.env.BOT_DEFAULT_MAX_CREDITS);
    const result = await context.backend.request<{
      content: string;
      runId: string;
      requestMessageId: string;
      citations: Array<Record<string, unknown>>;
    }>(
      context.session.accessToken,
      `/api/v1/ai/conversations/${context.state.activeConversationId}/messages/${messageId}/regenerate`,
      {
        method: "POST",
        headers: { "idempotency-key": `telegram-regenerate-${context.event.updateId}` },
        body: JSON.stringify({
          maxMicrocredits: Math.round(
            (Number.isFinite(maxCredits) && maxCredits > 0 ? maxCredits : 200) * 1_000_000,
          ),
        }),
      },
    );
    await sendLong(context, `${result.content}${citationText(result.citations)}`, {
      inline_keyboard: [
        [{ text: "Regenerate", callback_data: `ai:regen:${result.requestMessageId}` }],
      ],
    });
    await save(context, { lastUserMessageId: result.requestMessageId, lastRunId: null });
  } catch (error) {
    await explainUnavailable(context, error);
  }
};

const start = async (context: Context, argument: string): Promise<void> => {
  if (context.session.onboardingRequired) {
    await context.backend.request(context.session.accessToken, "/api/v1/account/profile", {
      method: "PATCH",
      body: JSON.stringify({ locale: context.state.locale }),
    });
    await save(context, { pendingAction: "onboarding_name" });
    await context.telegram.sendMessage(
      context.event.chatId,
      text(context.state.locale, "askName"),
      {
        force_reply: true,
        selective: true,
      },
    );
    return;
  }
  await context.backend.request(context.session.accessToken, "/api/v1/financial/balance");
  await context.telegram.sendMessage(
    context.event.chatId,
    text(context.state.locale, "welcome"),
    replyMenu(context.state.locale),
  );
  if (["ai", "lawyers", "research", "services", "profile"].includes(argument)) {
    await context.telegram.sendMessage(context.event.chatId, text(context.state.locale, "menu"), {
      inline_keyboard: [
        [
          directButton(
            context.env,
            context.state.locale,
            argument as "ai" | "lawyers" | "research" | "services" | "profile",
          ),
        ],
      ],
    });
  }
};

const handleCommand = async (
  context: Context,
  command: string,
  argument: string,
): Promise<boolean> => {
  if (command === "start") await start(context, argument);
  else if (command === "menu") await showMenu(context);
  else if (command === "new") {
    const model: Model = argument.toLowerCase() === "pro" ? "Pro" : context.state.activeModel;
    await createConversation(context, model);
    await context.telegram.sendMessage(
      context.event.chatId,
      text(context.state.locale, "newChat", { model }),
    );
  } else if (command === "balance") await balance(context);
  else if (command === "profile") await profile(context);
  else if (command === "help")
    await context.telegram.sendMessage(context.event.chatId, text(context.state.locale, "help"));
  else if (command === "cancel") {
    if (context.state.lastRunId !== null) {
      await context.backend.request(
        context.session.accessToken,
        `/api/v1/ai/runs/${context.state.lastRunId}/stop`,
        { method: "POST", body: "{}" },
      );
    }
    await save(context, { pendingAction: null, lastRunId: null });
    await context.telegram.sendMessage(
      context.event.chatId,
      text(context.state.locale, "cancelled"),
    );
  } else return false;
  return true;
};

const handleCallback = async (context: Context): Promise<void> => {
  if (context.event.type !== "callback_query") return;
  const data = context.event.callback.data ?? "";
  await context.telegram.answerCallback(context.event.callback.id);
  if (data === "menu:ai") {
    await context.telegram.sendMessage(
      context.event.chatId,
      text(context.state.locale, "askQuestion"),
    );
  } else if (data === "menu:balance") await balance(context);
  else if (data === "menu:profile") await profile(context);
  else if (data.startsWith("model:")) {
    const model = data.slice(6);
    if (model !== "Lite" && model !== "Pro") return;
    await save(context, {
      activeModel: model,
      activeConversationId: null,
      lastUserMessageId: null,
    });
    await context.telegram.sendMessage(
      context.event.chatId,
      text(context.state.locale, "modelChanged", { model }),
    );
  } else if (data.startsWith("lang:")) {
    const locale = data.slice(5);
    if (locale !== "uz" && locale !== "ru" && locale !== "en") return;
    await context.backend.request(context.session.accessToken, "/api/v1/account/profile", {
      method: "PATCH",
      body: JSON.stringify({ locale }),
    });
    await save(context, { locale });
    await context.telegram.sendMessage(context.event.chatId, text(locale, "languageChanged"));
  } else if (data.startsWith("ai:stop:")) {
    const runId = data.slice(8);
    await context.backend.request(context.session.accessToken, `/api/v1/ai/runs/${runId}/stop`, {
      method: "POST",
      body: "{}",
    });
    await save(context, { lastRunId: null });
    await context.telegram.sendMessage(context.event.chatId, text(context.state.locale, "stopped"));
  } else if (data.startsWith("ai:regen:")) {
    await regenerate(context, data.slice(9));
  }
};

export const handleEvent = async (context: Context): Promise<void> => {
  if (context.event.type === "callback_query") {
    await handleCallback(context);
    return;
  }
  const message = context.event.message;
  if (message.voice !== undefined || message.audio !== undefined) {
    await context.telegram.sendMessage(
      context.event.chatId,
      text(context.state.locale, "voiceUnavailable"),
      { inline_keyboard: [[directButton(context.env, context.state.locale, "ai")]] },
    );
    return;
  }
  if (message.document !== undefined || message.photo !== undefined) {
    await context.telegram.sendMessage(
      context.event.chatId,
      text(context.state.locale, "fileUnavailable"),
      { inline_keyboard: [[directButton(context.env, context.state.locale, "ai")]] },
    );
    return;
  }
  const value = message.text?.trim();
  if (value === undefined || value.length === 0) return;
  const command = commandOf(value);
  if (command !== null && (await handleCommand(context, command.command, command.argument))) return;
  if (context.state.pendingAction === "onboarding_name") {
    const displayName = value.slice(0, 64).trim();
    await context.backend.request(context.session.accessToken, "/api/v1/account/onboarding", {
      method: "PATCH",
      body: JSON.stringify({ displayName }),
    });
    await context.backend.request(context.session.accessToken, "/api/v1/financial/balance");
    await save(context, { pendingAction: null });
    await context.telegram.sendMessage(
      context.event.chatId,
      text(context.state.locale, "onboardingDone"),
      replyMenu(context.state.locale),
    );
    return;
  }
  const localized = labels[context.state.locale];
  if (value === localized.balance) await balance(context);
  else if (value === localized.profile) await profile(context);
  else if (value === localized.help)
    await context.telegram.sendMessage(context.event.chatId, text(context.state.locale, "help"));
  else if (value === localized.ai)
    await context.telegram.sendMessage(
      context.event.chatId,
      text(context.state.locale, "askQuestion"),
    );
  else await askAi(context, value);
};
