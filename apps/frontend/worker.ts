interface Env {
  API: Fetcher;
  ASSETS: Fetcher;
}

export default {
  async fetch(request, env): Promise<Response> {
    const url = new URL(request.url);
    if (url.pathname.startsWith("/api/")) {
      const headers = new Headers(request.headers);
      // The browser talks to this trusted same-origin frontend. CORS is not an
      // authorization mechanism between service-bound Workers.
      headers.delete("origin");
      return env.API.fetch(new Request(request, { headers }));
    }
    return env.ASSETS.fetch(request);
  },
} satisfies ExportedHandler<Env>;
