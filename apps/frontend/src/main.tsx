import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { LocaleProvider, ThemeProvider, YuristimMotionProvider } from "@yuristim/ui";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import { App } from "./app";
import { initializeTelegram, miniAppStartPath } from "./lib/telegram";
import "./styles.css";

const root = document.querySelector<HTMLDivElement>("#root");
if (root === null) throw new Error("Frontend root is missing");

const queryClient = new QueryClient({
  defaultOptions: {
    queries: { staleTime: 30_000, retry: 1, refetchOnWindowFocus: false },
    mutations: { retry: false },
  },
});

const bootstrap = async (): Promise<void> => {
  if (import.meta.env.DEV) {
    const { installDevelopmentPreview } = await import("./lib/development-preview");
    installDevelopmentPreview();
  }

  const startPath = miniAppStartPath();
  if (startPath !== null && window.location.pathname === "/") {
    window.history.replaceState(null, "", startPath);
  }

  createRoot(root).render(
    <StrictMode>
      <ThemeProvider telegramTheme={initializeTelegram()}>
        <LocaleProvider>
          <YuristimMotionProvider>
            <QueryClientProvider client={queryClient}>
              <BrowserRouter>
                <App />
              </BrowserRouter>
            </QueryClientProvider>
          </YuristimMotionProvider>
        </LocaleProvider>
      </ThemeProvider>
    </StrictMode>,
  );
};

void bootstrap();
