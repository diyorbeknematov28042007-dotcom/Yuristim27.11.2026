import type { Locale } from "./api";

const copy = {
  uz: {
    ai: "Yuristim AI",
    lawyers: "Yurist topish",
    research: "Yuridik izlanish",
    interactive: "Interaktiv xizmatlar",
    profile: "Profil va sozlamalar",
    newChat: "Yangi suhbat",
    history: "Suhbatlar tarixi",
    search: "Qidirish",
    unavailable: "Bu imkoniyat hozircha mavjud emas",
    working: "Ishlanmoqda",
  },
  ru: {
    ai: "Yuristim AI",
    lawyers: "Найти юриста",
    research: "Юридическое исследование",
    interactive: "Интерактивные услуги",
    profile: "Профиль и настройки",
    newChat: "Новый чат",
    history: "История чатов",
    search: "Поиск",
    unavailable: "Эта возможность пока недоступна",
    working: "В разработке",
  },
  en: {
    ai: "Yuristim AI",
    lawyers: "Find a lawyer",
    research: "Legal research",
    interactive: "Interactive services",
    profile: "Profile and settings",
    newChat: "New chat",
    history: "Chat history",
    search: "Search",
    unavailable: "This capability is currently unavailable",
    working: "In progress",
  },
} as const;

export type AppCopyKey = keyof (typeof copy)["uz"];
export const appCopy = (locale: Locale, key: AppCopyKey): string => copy[locale][key];
