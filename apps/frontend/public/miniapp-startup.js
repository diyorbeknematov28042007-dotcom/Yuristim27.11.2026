/* global document, window, location, MutationObserver, setTimeout, clearTimeout */
(() => {
  // This early shell never authenticates or reads initData. It only exposes loading/recovery UI.
  const phases = new Set();
  const trace = window.crypto?.randomUUID?.();
  const report = (phase) => {
    const observe =
      new window.URLSearchParams(window.location.search).get("timing") === "1" ||
      window.Telegram?.WebApp?.initDataUnsafe?.start_param === "timing15";
    if (!observe || !trace || phases.has(phase)) return;
    phases.add(phase);
    try {
      const nav = window.performance.getEntriesByType("navigation")[0];
      if (!nav) return;
      const assets = window.performance.getEntriesByType("resource");
      const delta = (end, start) => Math.max(0, Math.round((end || 0) - (start || 0)));
      const metrics = {
        elapsedMs: Math.round(window.performance.now()),
        redirectMs: delta(nav.redirectEnd, nav.redirectStart),
        fetchStartMs: Math.round(nav.fetchStart || 0),
        requestStartMs: Math.round(nav.requestStart || 0),
        dnsMs: delta(nav.domainLookupEnd, nav.domainLookupStart),
        connectMs: delta(nav.connectEnd, nav.connectStart),
        tlsMs: nav.secureConnectionStart > 0 ? delta(nav.connectEnd, nav.secureConnectionStart) : 0,
        requestWaitMs: delta(nav.responseStart, nav.requestStart),
        documentDownloadMs: delta(nav.responseEnd, nav.responseStart),
        documentResponseEndMs: Math.round(nav.responseEnd || 0),
        domInteractiveMs: Math.round(nav.domInteractive || 0),
        firstContentfulPaintMs: Math.round(
          window.performance.getEntriesByName("first-contentful-paint")[0]?.startTime || 0,
        ),
        assetTransferBytes: Math.round(
          assets.reduce((sum, item) => sum + (item.transferSize || 0), 0),
        ),
        assetEncodedBytes: Math.round(
          assets.reduce((sum, item) => sum + (item.encodedBodySize || 0), 0),
        ),
        assetCount: assets.length,
      };
      void window
        .fetch("/startup-timing", {
          method: "POST",
          credentials: "omit",
          keepalive: true,
          headers: { "content-type": "application/json" },
          body: JSON.stringify({
            id: trace,
            phase,
            native: Boolean(
              window.TelegramWebviewProxy ||
              window.external?.notify ||
              window.Telegram?.WebApp?.initData,
            ),
            metrics,
          }),
        })
        .catch(() => undefined);
    } catch {
      /* Observation must never block or change login. */
    }
  };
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
    report("shell");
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
    report,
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
      report("sdk");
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
