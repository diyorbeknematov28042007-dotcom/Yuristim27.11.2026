type TelegramTheme = "light" | "dark";

type TelegramWebApp = {
  initData: string;
  platform?: string;
  initDataUnsafe?: { start_param?: string };
  colorScheme?: TelegramTheme;
  viewportStableHeight?: number;
  safeAreaInset?: { top: number; right: number; bottom: number; left: number };
  contentSafeAreaInset?: { top: number; right: number; bottom: number; left: number };
  isVersionAtLeast?: (version: string) => boolean;
  requestFullscreen?: () => void;
  ready: () => void;
  expand: () => void;
  onEvent?: (name: string, listener: () => void) => void;
  offEvent?: (name: string, listener: () => void) => void;
  HapticFeedback?: { impactOccurred: (style: "light" | "medium") => void };
};

declare global {
  interface Window {
    Telegram?: { WebApp?: TelegramWebApp };
  }
}

// The SDK also creates WebApp in an ordinary browser with a default light theme.
// Its presence alone must not override website preferences or invoke native methods.
// initData is only a context hint here; identity is always verified by the API.
export const telegram = () => {
  const app = window.Telegram?.WebApp;
  return app?.initData ? app : undefined;
};
export const isMiniApp = (): boolean => Boolean(telegram()?.initData);

export const initializeTelegram = (): TelegramTheme | null => {
  const app = window.Telegram?.WebApp;
  // A native client can open without usable initData. Dismiss its loading overlay
  // so the explicit login/recovery screen remains reachable. This is not identity proof.
  const nativeContext =
    Boolean(app?.initData) || (app?.platform !== undefined && app.platform !== "unknown");
  if (app === undefined || !nativeContext) return null;
  app.ready();
  app.expand();
  const syncViewport = () => {
    if (app.viewportStableHeight && app.viewportStableHeight > 0) {
      document.documentElement.style.setProperty(
        "--yr-viewport-height",
        `${app.viewportStableHeight}px`,
      );
    }
    for (const side of ["top", "right", "bottom", "left"] as const) {
      const inset =
        Math.max(0, app.safeAreaInset?.[side] ?? 0) +
        Math.max(0, app.contentSafeAreaInset?.[side] ?? 0);
      document.documentElement.style.setProperty(
        `--yr-safe-${side}`,
        `max(env(safe-area-inset-${side}, 0px), ${inset}px)`,
      );
    }
  };
  syncViewport();
  for (const name of [
    "viewportChanged",
    "safeAreaChanged",
    "contentSafeAreaChanged",
    "fullscreenChanged",
  ]) {
    app.onEvent?.(name, syncViewport);
  }
  return app.colorScheme ?? null;
};

export const miniAppInitData = (): string | null => telegram()?.initData || null;

export const miniAppStartPath = (): string | null => {
  const parameter = telegram()?.initDataUnsafe?.start_param;
  if (parameter === undefined) return null;
  const paths: Readonly<Record<string, string>> = {
    ai: "/",
    lawyers: "/lawyers",
    research: "/research",
    services: "/interactive",
    profile: "/profile",
  };
  return paths[parameter] ?? null;
};

/** Fullscreen is explicit because Telegram may require a user gesture. */
export const requestTelegramFullscreen = (): boolean => {
  const app = telegram();
  if (app?.isVersionAtLeast?.("8.0") !== true || app.requestFullscreen === undefined) return false;
  app.requestFullscreen();
  return true;
};
