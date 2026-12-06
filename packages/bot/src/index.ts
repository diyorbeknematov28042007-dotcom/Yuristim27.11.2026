export type Locale = "uz" | "ru" | "en";
export type Model = "Lite" | "Pro";

export type TelegramUser = {
  id: number;
  is_bot?: boolean;
  first_name: string;
  last_name?: string;
  username?: string;
  language_code?: string;
};

export type TelegramMessage = {
  message_id: number;
  from?: TelegramUser;
  chat: { id: number; type: string };
  text?: string;
  voice?: { file_id: string; duration: number };
  audio?: { file_id: string };
  document?: { file_id: string; file_name?: string; mime_type?: string; file_size?: number };
  photo?: Array<{ file_id: string; file_size?: number }>;
};

export type TelegramCallbackQuery = {
  id: string;
  from: TelegramUser;
  data?: string;
  message?: TelegramMessage;
};

export type TelegramUpdate = {
  update_id: number;
  message?: TelegramMessage;
  callback_query?: TelegramCallbackQuery;
};

export type BotEvent =
  | {
      type: "message";
      updateId: number;
      user: TelegramUser;
      chatId: string;
      message: TelegramMessage;
    }
  | {
      type: "callback_query";
      updateId: number;
      user: TelegramUser;
      chatId: string;
      callback: TelegramCallbackQuery;
    };

const safeTelegramId = (value: unknown): value is number =>
  typeof value === "number" && Number.isSafeInteger(value) && value > 0;

export const parseTelegramUpdate = (value: unknown): BotEvent | null => {
  if (typeof value !== "object" || value === null) return null;
  const update = value as TelegramUpdate;
  if (!safeTelegramId(update.update_id)) return null;
  if (
    update.message !== undefined &&
    update.message.chat.type === "private" &&
    safeTelegramId(update.message.chat.id) &&
    update.message.from !== undefined &&
    safeTelegramId(update.message.from.id) &&
    update.message.from.is_bot !== true
  ) {
    return {
      type: "message",
      updateId: update.update_id,
      user: update.message.from,
      chatId: String(update.message.chat.id),
      message: update.message,
    };
  }
  const callback = update.callback_query;
  if (
    callback?.message !== undefined &&
    callback.message.chat.type === "private" &&
    safeTelegramId(callback.message.chat.id) &&
    safeTelegramId(callback.from.id) &&
    callback.from.is_bot !== true
  ) {
    return {
      type: "callback_query",
      updateId: update.update_id,
      user: callback.from,
      chatId: String(callback.message.chat.id),
      callback,
    };
  }
  return null;
};

export const localeFromLanguage = (languageCode: string | undefined): Locale => {
  const language = languageCode?.toLowerCase().split("-")[0];
  return language === "ru" || language === "en" ? language : "uz";
};

const translations = {
  uz: {
    welcome: "Yuristim’ga xush kelibsiz. Kerakli xizmatni tanlang.",
    askName: "Sizni kim deb chaqirsak bo‘ladi?",
    onboardingDone: "Tanishganimdan xursandman. Boshlang‘ich kreditlaringiz tayyor.",
    menu: "Asosiy menyu",
    newChat: "Yangi {model} suhbati ochildi. Huquqiy savolingizni yozing.",
    askQuestion: "Huquqiy savolingizni yozing.",
    cancelled: "Joriy amal bekor qilindi.",
    help: "Buyruqlar: /start, /menu, /new, /balance, /profile, /help, /cancel. Murakkab xizmatlar Mini App’da ochiladi.",
    balance: "Balans: {credits} kredit\nBand qilingan: {reserved} kredit",
    profile: "Profil: {name}\nTil: {locale}\nTarif: {plan}\nHolat: {status}",
    unavailable: "Bu imkoniyat hozircha mavjud emas: {reason}",
    fileUnavailable: "Fayl va hujjat tahlili private storage ishga tushmaguncha mavjud emas.",
    voiceUnavailable: "Ovozli xabarlar voice provider tasdiqlanmaguncha mavjud emas.",
    modelChanged: "Model {model} ga o‘zgartirildi. Keyingi savol yangi suhbatda ochiladi.",
    languageChanged: "Til o‘zbekchaga o‘zgartirildi.",
    stopped: "Javobni to‘xtatish so‘rovi yuborildi.",
    regenerating: "Javob qayta yaratilmoqda…",
    working: "Javob tayyorlanmoqda…",
    retry: "Vaqtinchalik texnik xato. Birozdan keyin qayta urinib ko‘ring.",
    legalNotice: "Yuristim huquqiy axborot beradi; muhim qaror uchun mutaxassis bilan tekshiring.",
  },
  ru: {
    welcome: "Добро пожаловать в Yuristim. Выберите нужный сервис.",
    askName: "Как к вам обращаться?",
    onboardingDone: "Рад знакомству. Начальные кредиты готовы.",
    menu: "Главное меню",
    newChat: "Новый чат {model} открыт. Напишите юридический вопрос.",
    askQuestion: "Напишите ваш юридический вопрос.",
    cancelled: "Текущее действие отменено.",
    help: "Команды: /start, /menu, /new, /balance, /profile, /help, /cancel. Сложные сервисы открываются в Mini App.",
    balance: "Баланс: {credits} кредитов\nЗарезервировано: {reserved} кредитов",
    profile: "Профиль: {name}\nЯзык: {locale}\nТариф: {plan}\nСтатус: {status}",
    unavailable: "Функция пока недоступна: {reason}",
    fileUnavailable: "Работа с файлами недоступна до запуска приватного хранилища.",
    voiceUnavailable: "Голосовые сообщения недоступны до утверждения voice-провайдера.",
    modelChanged: "Выбрана модель {model}. Следующий вопрос откроет новый чат.",
    languageChanged: "Язык изменён на русский.",
    stopped: "Запрос на остановку ответа отправлен.",
    regenerating: "Ответ создаётся заново…",
    working: "Ответ готовится…",
    retry: "Временная техническая ошибка. Попробуйте позже.",
    legalNotice:
      "Yuristim предоставляет правовую информацию; важное решение проверьте со специалистом.",
  },
  en: {
    welcome: "Welcome to Yuristim. Choose a service.",
    askName: "What should we call you?",
    onboardingDone: "Nice to meet you. Your initial credits are ready.",
    menu: "Main menu",
    newChat: "A new {model} chat is ready. Send your legal question.",
    askQuestion: "Send your legal question.",
    cancelled: "The current action was cancelled.",
    help: "Commands: /start, /menu, /new, /balance, /profile, /help, /cancel. Complex services open in the Mini App.",
    balance: "Balance: {credits} credits\nReserved: {reserved} credits",
    profile: "Profile: {name}\nLanguage: {locale}\nPlan: {plan}\nStatus: {status}",
    unavailable: "This capability is currently unavailable: {reason}",
    fileUnavailable: "File processing is unavailable until private storage is enabled.",
    voiceUnavailable: "Voice messages are unavailable until a voice provider is approved.",
    modelChanged: "Model changed to {model}. Your next question will start a new chat.",
    languageChanged: "Language changed to English.",
    stopped: "A request to stop the response was sent.",
    regenerating: "Regenerating the response…",
    working: "Preparing the response…",
    retry: "Temporary technical error. Please try again later.",
    legalNotice:
      "Yuristim provides legal information; verify important decisions with a professional.",
  },
} as const;

export type CopyKey = keyof (typeof translations)["uz"];

export const text = (
  locale: Locale,
  key: CopyKey,
  values: Readonly<Record<string, string | number>> = {},
): string => {
  let result: string = translations[locale][key];
  for (const [name, value] of Object.entries(values)) {
    result = result.replaceAll(`{${name}}`, String(value));
  }
  return result;
};

export const commandOf = (value: string): { command: string; argument: string } | null => {
  const match = value.trim().match(/^\/([a-z]+)(?:@[A-Za-z0-9_]+)?(?:\s+(.+))?$/iu);
  return match === null
    ? null
    : { command: match[1]!.toLowerCase(), argument: match[2]?.trim() ?? "" };
};

export const splitTelegramText = (value: string, maximum = 4_000): string[] => {
  if (value.length <= maximum) return [value];
  const parts: string[] = [];
  let remaining = value;
  while (remaining.length > maximum) {
    const candidate = remaining.slice(0, maximum);
    const boundary = Math.max(candidate.lastIndexOf("\n"), candidate.lastIndexOf(" "));
    const index = boundary > maximum / 2 ? boundary : maximum;
    parts.push(remaining.slice(0, index).trimEnd());
    remaining = remaining.slice(index).trimStart();
  }
  if (remaining.length > 0) parts.push(remaining);
  return parts;
};

export const startAppPath = (parameter: string): string => {
  const paths: Record<string, string> = {
    ai: "/",
    lawyers: "/lawyers",
    research: "/research",
    services: "/interactive",
    profile: "/profile",
  };
  return paths[parameter] ?? "/";
};
