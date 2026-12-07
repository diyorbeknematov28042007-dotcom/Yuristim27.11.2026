import { webcrypto } from "node:crypto";
import { afterEach, describe, expect, it, vi } from "vitest";
import { serveTelegramSdk, telegramSdkPath } from "../telegram-sdk";

const context = {
  waitUntil: vi.fn(),
  passThroughOnException: vi.fn(),
  props: {},
} as unknown as ExecutionContext;
const emptyCache = () => {
  vi.stubGlobal("caches", {
    open: vi.fn().mockResolvedValue({ match: vi.fn().mockResolvedValue(undefined), put: vi.fn() }),
  });
};
afterEach(() => vi.unstubAllGlobals());

describe("pinned same-origin Telegram SDK proxy", () => {
  it("rejects redirects without forwarding client cookies or query parameters", async () => {
    emptyCache();
    const fetchMock = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValue(
        new Response("", { status: 302, headers: { location: "https://untrusted.test/evil.js" } }),
      );
    const response = await serveTelegramSdk(
      new Request(`https://frontend.test${telegramSdkPath}?private=value`, {
        headers: { cookie: "sensitive-cookie" },
      }),
      context,
    );
    expect(response.status).toBe(503);
    expect(response.headers.get("cache-control")).toBe("no-store");
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock).toHaveBeenCalledWith(
      "https://telegram.org/js/telegram-web-app.js?65",
      expect.objectContaining({
        redirect: "manual",
        headers: { accept: "application/javascript" },
      }),
    );
    expect(JSON.stringify(fetchMock.mock.calls)).not.toContain("sensitive-cookie");
    expect(JSON.stringify(fetchMock.mock.calls)).not.toContain("private=value");
  });

  it("rejects changed script bytes instead of executing an unreviewed SDK", async () => {
    emptyCache();
    vi.stubGlobal("crypto", webcrypto);
    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response("unreviewed-script", { status: 200 }),
    );
    const response = await serveTelegramSdk(
      new Request(`https://frontend.test${telegramSdkPath}`),
      context,
    );
    expect(response.status).toBe(503);
    expect(await response.text()).not.toContain("unreviewed-script");
  });

  it("cancels oversized upstream bodies and never caches them", async () => {
    emptyCache();
    const cancel = vi.fn();
    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response(
        new ReadableStream({
          start(controller) {
            controller.enqueue(new Uint8Array(262_145));
          },
          cancel,
        }),
        { status: 200 },
      ),
    );
    const response = await serveTelegramSdk(
      new Request(`https://frontend.test${telegramSdkPath}`),
      context,
    );
    expect(response.status).toBe(503);
    expect(cancel).toHaveBeenCalledOnce();
  });
});
