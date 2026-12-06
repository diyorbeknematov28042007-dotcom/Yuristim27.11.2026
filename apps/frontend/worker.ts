import { proxyBrowserApi } from "@yuristim/security";

interface Env {
  API: Fetcher;
  ASSETS: Fetcher;
}

export default {
  async fetch(request, env): Promise<Response> {
    const url = new URL(request.url);
    if (url.pathname.startsWith("/api/")) {
      return proxyBrowserApi(request, env.API);
    }
    return env.ASSETS.fetch(request);
  },
} satisfies ExportedHandler<Env>;
