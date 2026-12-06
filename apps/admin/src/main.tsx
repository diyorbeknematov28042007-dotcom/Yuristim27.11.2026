import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { LocaleProvider, ThemeProvider, YuristimMotionProvider } from "@yuristim/ui";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import { App } from "./app";
import "./styles.css";

const root = document.querySelector<HTMLDivElement>("#root");
if (root === null) throw new Error("Admin root is missing");

const client = new QueryClient({
  defaultOptions: {
    queries: { staleTime: 20_000, retry: 1, refetchOnWindowFocus: false },
    mutations: { retry: false },
  },
});

createRoot(root).render(
  <StrictMode>
    <ThemeProvider>
      <LocaleProvider>
        <YuristimMotionProvider>
          <QueryClientProvider client={client}>
            <BrowserRouter>
              <App />
            </BrowserRouter>
          </QueryClientProvider>
        </YuristimMotionProvider>
      </LocaleProvider>
    </ThemeProvider>
  </StrictMode>,
);
