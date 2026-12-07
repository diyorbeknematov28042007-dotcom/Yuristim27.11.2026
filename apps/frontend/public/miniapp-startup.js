/* global document, window, location, MutationObserver, setTimeout, clearTimeout */
(() => {
  // This early shell never authenticates or reads initData. It only exposes loading/recovery UI.
  let lastFailure = null;
  let reloadBound = false;
  const showFailure = (message) => {
    lastFailure = message;
    const label = document.getElementById("startup-message");
    const actions = document.getElementById("startup-actions");
    if (label) label.textContent = message;
    if (actions) actions.hidden = false;
  };
  let readySent = false;
  const revealShell = () => {
    if (!document.getElementById("startup-screen")) return;
    const reload = document.getElementById("startup-reload");
    if (reload && !reloadBound) {
      reloadBound = true;
      reload.addEventListener("click", () => location.reload());
    }
    if (lastFailure !== null) showFailure(lastFailure);
    if (readySent) return;
    try {
      // Same readiness transport as the official SDK; no identity or message handler is installed.
      if (typeof window.TelegramWebviewProxy?.postEvent === "function") {
        window.TelegramWebviewProxy.postEvent("web_app_ready", JSON.stringify(""));
        readySent = true;
      } else if (typeof window.external?.notify === "function") {
        window.external.notify(JSON.stringify({ eventType: "web_app_ready", eventData: "" }));
        readySent = true;
      } else if (window.parent !== window) {
        const origin = new URL(document.referrer).origin;
        if (origin === "https://web.telegram.org") {
          window.parent.postMessage(
            JSON.stringify({ eventType: "web_app_ready", eventData: "" }),
            origin,
          );
          readySent = true;
        }
      }
    } catch {
      // The SDK will retry native readiness when available; an unavailable bridge is not identity proof.
    }
  };
  const observer = new MutationObserver(() => {
    if (document.getElementById("startup-reload")) {
      revealShell();
      observer.disconnect();
    }
  });
  observer.observe(document.documentElement, { childList: true, subtree: true });
  document.addEventListener("DOMContentLoaded", revealShell, { once: true });

  let watchdog = setTimeout(() => {
    showFailure("Yuristim yuklanmadi (Y02). Qayta yuklang yoki veb-saytni oching.");
    revealShell();
  }, 12_000);
  const state = {
    complete: () => {
      clearTimeout(watchdog);
      watchdog = null;
      observer.disconnect();
    },
    fail: (message) => {
      clearTimeout(watchdog);
      showFailure(message);
      revealShell();
    },
    sdkReady: null,
  };
  window.__yuristimStartup = state;
  state.sdkReady = new Promise((resolve) => {
    let settled = false;
    const script = document.createElement("script");
    const done = (ok) => {
      if (settled) return;
      settled = true;
      clearTimeout(timeout);
      if (!ok)
        state.fail(
          "Telegram bilan ulanish amalga oshmadi (Y01). Qayta yuklang yoki veb-saytni oching.",
        );
      resolve(ok);
    };
    const timeout = setTimeout(() => done(false), 7_000);
    script.async = true;
    script.src = "/telegram-sdk/baa788a6f686f423.js";
    script.onload = () => done(typeof window.Telegram?.WebApp?.ready === "function");
    script.onerror = () => done(false);
    document.head.appendChild(script);
  });
})();
