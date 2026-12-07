// Reviewed official SDK. A new upstream version requires an explicit hash update.
export const telegramSdkPath = "/telegram-sdk/baa788a6f686f423.js";
const source = "https://telegram.org/js/telegram-web-app.js?65";
const expectedSha256 = "baa788a6f686f4238db1b82ce8e76470930af7411b18b521ebb95a2c1480a267";

export const serveTelegramSdk = async (
  request: Request,
  context: ExecutionContext,
): Promise<Response> => {
  if (!["GET", "HEAD"].includes(request.method)) {
    return new Response(null, { status: 405, headers: { Allow: "GET, HEAD" } });
  }
  const key = new Request(new URL(telegramSdkPath, request.url));
  const cache = await caches.open("yuristim-telegram-sdk-v3").catch(() => undefined);
  const cached = await cache?.match(key).catch(() => undefined);
  if (cached !== undefined) {
    return request.method === "HEAD"
      ? new Response(null, { status: cached.status, headers: cached.headers })
      : cached;
  }
  try {
    // Never forward browser cookies, initData, query parameters or request headers.
    const upstream = await fetch(source, {
      headers: { accept: "application/javascript" },
      redirect: "manual",
      signal: AbortSignal.timeout(5_000),
    });
    if (upstream.status !== 200) throw new Error("SDK upstream unavailable");
    if (upstream.body === null) throw new Error("SDK body missing");
    const reader = upstream.body.getReader();
    const chunks: Uint8Array[] = [];
    let length = 0;
    for (;;) {
      const part = await reader.read();
      if (part.done) break;
      length += part.value.byteLength;
      if (length > 262_144) {
        await reader.cancel();
        throw new Error("SDK exceeds bound");
      }
      chunks.push(part.value);
    }
    const bytes = new Uint8Array(length);
    let offset = 0;
    for (const chunk of chunks) {
      bytes.set(chunk, offset);
      offset += chunk.byteLength;
    }
    const digest = new Uint8Array(await crypto.subtle.digest("SHA-256", bytes));
    const sha = [...digest].map((byte) => byte.toString(16).padStart(2, "0")).join("");
    if (sha !== expectedSha256) throw new Error("SDK integrity mismatch");
    const response = new Response(bytes, {
      headers: {
        "Content-Type": "application/javascript; charset=utf-8",
        "Cache-Control": "public, max-age=86400, immutable",
        "X-Content-Type-Options": "nosniff",
        "Referrer-Policy": "no-referrer",
        ETag: `"${expectedSha256}"`,
      },
    });
    if (cache !== undefined)
      context.waitUntil(cache.put(key, response.clone()).catch(() => undefined));
    return request.method === "HEAD" ? new Response(null, { headers: response.headers }) : response;
  } catch {
    // Return no executable upstream body or diagnostics containing URLs/credentials.
    return new Response("Telegram SDK temporarily unavailable", {
      status: 503,
      headers: { "Content-Type": "text/plain", "Cache-Control": "no-store" },
    });
  }
};
