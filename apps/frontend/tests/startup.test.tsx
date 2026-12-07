import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
import { render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { StartupErrorBoundary } from "../src/components/startup-error-boundary";

const source = readFileSync("apps/frontend/public/miniapp-startup.js", "utf8");
const shell = () => {
  document.body.innerHTML =
    '<main id="startup-screen"><p id="startup-message">Yuklanmoqda</p><div id="startup-actions" hidden><button id="startup-reload">Qayta yuklash</button></div></main>';
};
const start = () => {
  runInNewContext(source, {
    window,
    document,
    location: window.location,
    MutationObserver,
    URL,
    setTimeout,
    clearTimeout,
  });
};
const bridgeWindow = window as unknown as {
  TelegramWebviewProxy?: { postEvent: ReturnType<typeof vi.fn> };
};

afterEach(() => {
  vi.clearAllTimers();
  vi.useRealTimers();
  delete window.__yuristimStartup;
  delete window.Telegram;
  delete bridgeWindow.TelegramWebviewProxy;
  document.head.querySelectorAll('script[src^="/telegram-sdk/"]').forEach((node) => node.remove());
  document.body.innerHTML = "";
});

describe("Mini App startup recovery", () => {
  it("releases native loading and shows usable recovery when the SDK stalls", async () => {
    vi.useFakeTimers();
    shell();
    const postEvent = vi.fn();
    bridgeWindow.TelegramWebviewProxy = { postEvent };
    start();
    await Promise.resolve();
    expect(postEvent).toHaveBeenCalledWith("web_app_ready", JSON.stringify(""));
    await vi.advanceTimersByTimeAsync(7_001);
    expect(await window.__yuristimStartup?.sdkReady).toBe(false);
    expect(document.getElementById("startup-message")).toHaveTextContent("Y01");
    expect(document.getElementById("startup-actions")).not.toHaveAttribute("hidden");
    expect(screen.getByRole("button", { name: "Qayta yuklash" })).toBeVisible();
  });

  it("retains an early SDK failure until the shell exists", async () => {
    vi.useFakeTimers();
    document.body.innerHTML = "";
    start();
    document.head.querySelector('script[src^="/telegram-sdk/"]')?.dispatchEvent(new Event("error"));
    shell();
    await Promise.resolve();
    expect(await window.__yuristimStartup?.sdkReady).toBe(false);
    expect(document.getElementById("startup-message")).toHaveTextContent("Y01");
    expect(screen.getByRole("button", { name: "Qayta yuklash" })).toBeVisible();
  });

  it("waits for the real SDK object and permits successful app bootstrap", async () => {
    vi.useFakeTimers();
    shell();
    start();
    window.Telegram = { WebApp: { initData: "", ready: vi.fn(), expand: vi.fn() } };
    document.head.querySelector('script[src^="/telegram-sdk/"]')?.dispatchEvent(new Event("load"));
    expect(await window.__yuristimStartup?.sdkReady).toBe(true);
    window.__yuristimStartup?.complete();
    await vi.advanceTimersByTimeAsync(13_000);
    expect(document.getElementById("startup-actions")).toHaveAttribute("hidden");
  });

  it("keeps a recovery screen after an authenticated component render crashes", () => {
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    const Broken = (): never => {
      throw new Error("synthetic component error");
    };
    render(
      <StartupErrorBoundary>
        <Broken />
      </StartupErrorBoundary>,
    );
    expect(screen.getByRole("alert")).toHaveTextContent("Y04");
    expect(screen.getByRole("button", { name: "Qayta yuklash" })).toBeEnabled();
    expect(screen.queryByText("synthetic component error")).not.toBeInTheDocument();
  });
});
