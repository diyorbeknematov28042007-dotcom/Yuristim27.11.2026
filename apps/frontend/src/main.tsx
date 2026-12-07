import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { LocaleProvider, ThemeProvider, YuristimMotionProvider } from "@yuristim/ui";
import { StrictMode, useEffect, useState, type ReactNode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import { App } from "./app";
import { StartupErrorBoundary } from "./components/startup-error-boundary";
import { initializeTelegram, miniAppStartPath, telegram } from "./lib/telegram";
import "./styles.css";

declare global {
  interface Window {
    __yuristimStartup?: {
      sdkReady: Promise<boolean>;
      report: (phase: "shell" | "sdk" | "app") => void;
      complete: () => void;
      fail: (message: string) => void;
    };
  }
}

const root = document.querySelector<HTMLDivElement>("#root");
if (root === null) throw new Error("Frontend root is missing");

const queryClient = new QueryClient({
  defaultOptions: {
    queries: { staleTime: 30_000, retry: 1, refetchOnWindowFocus: false },
    mutations: { retry: false },
  },
});

const TelegramThemeProvider = ({ children }: { children: ReactNode }) => {
  const [theme, setTheme] = useState(() => telegram()?.colorScheme ?? null);
  useEffect(() => {
    const app = telegram();
    const changed = () => setTheme(app?.colorScheme ?? null);
    app?.onEvent?.("themeChanged", changed);
    return () => app?.offEvent?.("themeChanged", changed);
  }, []);
  return <ThemeProvider telegramTheme={theme}>{children}</ThemeProvider>;
};

const bootstrap = async (): Promise<void> => {
  if (import.meta.env.DEV) {
    const { installDevelopmentPreview } = await import("./lib/development-preview");
    installDevelopmentPreview();
  }

  const startup = window.__yuristimStartup;
  if (startup !== undefined && !(await startup.sdkReady)) return;
  initializeTelegram();
  const startPath = miniAppStartPath();
  if (startPath !== null && window.location.pathname === "/") {
    window.history.replaceState(null, "", startPath);
  }

  createRoot(root).render(
    <StrictMode>
      <StartupErrorBoundary>
        <TelegramThemeProvider>
          <LocaleProvider>
            <YuristimMotionProvider>
              <QueryClientProvider client={queryClient}>
                <BrowserRouter>
                  <App />
                </BrowserRouter>
              </QueryClientProvider>
            </YuristimMotionProvider>
          </LocaleProvider>
        </TelegramThemeProvider>
      </StartupErrorBoundary>
    </StrictMode>,
  );
  startup?.complete();
};

void bootstrap().catch(() => {
  window.__yuristimStartup?.fail(
    "Yuristim ishga tushmadi (Y03). Qayta yuklang yoki veb-saytni oching.",
  );
});
