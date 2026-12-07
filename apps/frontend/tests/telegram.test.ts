import { afterEach, describe, expect, it, vi } from "vitest";
import {
  initializeTelegram,
  isMiniApp,
  miniAppInitData,
  miniAppStartPath,
  requestTelegramFullscreen,
  telegram,
} from "../src/lib/telegram";

afterEach(() => {
  delete window.Telegram;
  document.documentElement.removeAttribute("style");
});

describe("Telegram SDK platform detection", () => {
  it("keeps ordinary website theme and viewport independent of the loaded SDK", () => {
    const ready = vi.fn();
    const expand = vi.fn();
    const requestFullscreen = vi.fn();
    window.Telegram = {
      WebApp: {
        initData: "",
        colorScheme: "light",
        viewportStableHeight: 600,
        initDataUnsafe: { start_param: "research" },
        ready,
        expand,
        requestFullscreen,
        isVersionAtLeast: () => true,
      },
    };
    expect(telegram()).toBeUndefined();
    expect(isMiniApp()).toBe(false);
    expect(miniAppInitData()).toBeNull();
    expect(miniAppStartPath()).toBeNull();
    expect(initializeTelegram()).toBeNull();
    expect(requestTelegramFullscreen()).toBe(false);
    expect(document.documentElement.style.getPropertyValue("--yr-viewport-height")).toBe("");
    expect(ready).not.toHaveBeenCalled();
    expect(expand).not.toHaveBeenCalled();
    expect(requestFullscreen).not.toHaveBeenCalled();
  });

  it("dismisses native loading without trusting a missing initData identity", () => {
    const ready = vi.fn();
    const expand = vi.fn();
    window.Telegram = { WebApp: { initData: "", platform: "ios", ready, expand } };
    expect(isMiniApp()).toBe(false);
    expect(miniAppInitData()).toBeNull();
    initializeTelegram();
    expect(ready).toHaveBeenCalledOnce();
    expect(expand).toHaveBeenCalledOnce();
  });

  it("retains native Mini App theme, viewport events and allowlisted deep links", () => {
    const ready = vi.fn();
    const expand = vi.fn();
    const listeners = new Map<string, () => void>();
    const app = {
      initData: "synthetic-context-hint-not-a-verified-identity",
      colorScheme: "dark" as const,
      viewportStableHeight: 700,
      initDataUnsafe: { start_param: "research" },
      ready,
      expand,
      onEvent: (name: string, callback: () => void) => listeners.set(name, callback),
    };
    window.Telegram = { WebApp: app };
    expect(isMiniApp()).toBe(true);
    expect(initializeTelegram()).toBe("dark");
    expect(miniAppStartPath()).toBe("/research");
    expect(ready).toHaveBeenCalledOnce();
    expect(expand).toHaveBeenCalledOnce();
    app.viewportStableHeight = 650;
    listeners.get("viewportChanged")?.();
    expect(document.documentElement.style.getPropertyValue("--yr-viewport-height")).toBe("650px");
    app.initDataUnsafe.start_param = "https://untrusted.test";
    expect(miniAppStartPath()).toBeNull();
  });
});
