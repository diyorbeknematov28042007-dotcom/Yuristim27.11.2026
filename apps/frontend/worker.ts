import { serveTelegramSdk, telegramSdkPath } from "./telegram-sdk";
import { proxyBrowserApi } from "@yuristim/security";

interface Env {
  API: Fetcher;
  ASSETS: Fetcher;
}

export default {
  async fetch(request, env, context): Promise<Response> {
    const url = new URL(request.url);
    if (url.pathname === telegramSdkPath) return serveTelegramSdk(request, context);
    if (url.pathname.startsWith("/api/")) {
      return proxyBrowserApi(request, env.API);
    }
    return env.ASSETS.fetch(request);
  },
} satisfies ExportedHandler<Env>;
