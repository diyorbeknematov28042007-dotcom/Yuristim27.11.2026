type TelegramTheme = "light" | "dark";

type TelegramWebApp = {
  initData: string;
  colorScheme?: TelegramTheme;
  ready: () => void;
  expand: () => void;
  onEvent?: (name: "themeChanged", listener: () => void) => void;
  offEvent?: (name: "themeChanged", listener: () => void) => void;
  HapticFeedback?: { impactOccurred: (style: "light" | "medium") => void };
};

declare global {
  interface Window {
    Telegram?: { WebApp?: TelegramWebApp };
  }
}

export const telegram = () => window.Telegram?.WebApp;
export const isMiniApp = (): boolean => Boolean(telegram()?.initData);

export const initializeTelegram = (): TelegramTheme | null => {
  const app = telegram();
  if (app === undefined) return null;
  app.ready();
  app.expand();
  return app.colorScheme ?? null;
};

export const miniAppInitData = (): string | null => telegram()?.initData || null;
