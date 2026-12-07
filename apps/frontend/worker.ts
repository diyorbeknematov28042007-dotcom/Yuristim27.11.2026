import { receiveStartupTiming } from "./startup-timing";
import { serveTelegramSdk, telegramSdkPath } from "./telegram-sdk";
import { proxyBrowserApi } from "@yuristim/security";

interface Env {
  API: Fetcher;
  ASSETS: Fetcher;
  STARTUP_TIMING_UNTIL?: string;
}

export default {
  async fetch(request: Request, env: Env, context: ExecutionContext): Promise<Response> {
    const url = new URL(request.url);
    if (url.pathname === "/startup-timing")
      return receiveStartupTiming(request, env.STARTUP_TIMING_UNTIL);
    if (url.pathname === telegramSdkPath) return serveTelegramSdk(request, context);
    if (url.pathname.startsWith("/api/")) {
      return proxyBrowserApi(request, env.API);
    }
    const response = await env.ASSETS.fetch(request);
    // Vite content-hashed public assets can be reused across launches. HTML and APIs stay no-store.
    if (
      ["GET", "HEAD"].includes(request.method) &&
      url.pathname.startsWith("/assets/") &&
      response.status === 200 &&
      /-[A-Za-z0-9_-]{8,}\.(js|css|png|webp|svg|woff2?)$/.test(url.pathname) &&
      !response.headers.has("set-cookie") &&
      /^(application\/(javascript|x-javascript|font-woff)|text\/(css|javascript)|image\/|font\/)/.test(
        response.headers.get("content-type") ?? "",
      )
    ) {
      const headers = new Headers(response.headers);
      headers.set("cache-control", "public, max-age=31536000, immutable");
      return new Response(response.body, { status: response.status, headers });
    }
    return response;
  },
} satisfies ExportedHandler<Env>;
