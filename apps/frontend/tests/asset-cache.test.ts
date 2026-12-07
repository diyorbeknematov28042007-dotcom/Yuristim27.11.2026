import { describe, expect, it, vi } from "vitest";
import worker from "../worker";

const context = {
  waitUntil: vi.fn(),
  passThroughOnException: vi.fn(),
  props: {},
} as unknown as ExecutionContext;
const environment = (headers: Record<string, string> = {}) => ({
  API: { fetch: vi.fn(), connect: vi.fn() },
  ASSETS: {
    connect: vi.fn(),
    fetch: vi.fn().mockResolvedValue(
      new Response("public asset", {
        headers: {
          "cache-control": "no-store",
          "content-type": "application/javascript",
          ...headers,
        },
      }),
    ),
  },
});

describe("public content-hashed asset caching", () => {
  it("reuses versioned assets while retaining no-store for HTML and unversioned scripts", async () => {
    const env = environment();
    expect(
      (
        await worker.fetch(
          new Request("https://frontend.test/assets/index-abcdefgh.js"),
          env,
          context,
        )
      ).headers.get("cache-control"),
    ).toBe("public, max-age=31536000, immutable");
    expect(
      (await worker.fetch(new Request("https://frontend.test/"), env, context)).headers.get(
        "cache-control",
      ),
    ).toBe("no-store");
    expect(
      (
        await worker.fetch(new Request("https://frontend.test/miniapp-startup.js"), env, context)
      ).headers.get("cache-control"),
    ).toBe("no-store");
  });
  it("does not cache a missing-asset HTML fallback as an immutable script", async () => {
    const response = await worker.fetch(
      new Request("https://frontend.test/assets/missing-abcdefgh.js"),
      environment({ "content-type": "text/html" }),
      context,
    );
    expect(response.headers.get("cache-control")).toBe("no-store");
  });
  it("never marks a cookie-setting response as publicly cacheable", async () => {
    const response = await worker.fetch(
      new Request("https://frontend.test/assets/index-abcdefgh.js"),
      environment({ "set-cookie": "synthetic=private" }),
      context,
    );
    expect(response.headers.get("cache-control")).toBe("no-store");
  });
});
