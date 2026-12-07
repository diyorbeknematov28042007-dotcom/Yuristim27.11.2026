const keys = new Set([
  "elapsedMs",
  "redirectMs",
  "fetchStartMs",
  "requestStartMs",
  "dnsMs",
  "connectMs",
  "tlsMs",
  "requestWaitMs",
  "documentDownloadMs",
  "documentResponseEndMs",
  "domInteractiveMs",
  "firstContentfulPaintMs",
  "assetTransferBytes",
  "assetEncodedBytes",
  "assetCount",
]);

// Short staging-only observation window. No sessions, initData, URLs or device identifiers.
export const receiveStartupTiming = async (
  request: Request,
  enabledUntil: string | undefined,
): Promise<Response> => {
  const headers = { "Cache-Control": "no-store" };
  if (!enabledUntil || !Number.isFinite(Number(enabledUntil)) || Date.now() >= Number(enabledUntil))
    return new Response(null, { status: 404, headers });
  if (request.method !== "POST") return new Response(null, { status: 405, headers });
  const origin = request.headers.get("origin");
  const site = request.headers.get("sec-fetch-site");
  if (
    (origin !== null && origin !== new URL(request.url).origin) ||
    (site !== null && site !== "same-origin") ||
    (origin === null && site !== "same-origin")
  )
    return new Response(null, { status: 403, headers });
  try {
    const reader = request.body?.getReader();
    if (!reader) return new Response(null, { status: 400, headers });
    const chunks: Uint8Array[] = [];
    let size = 0;
    for (;;) {
      const part = await reader.read();
      if (part.done) break;
      size += part.value.length;
      if (size > 2048) {
        await reader.cancel();
        return new Response(null, { status: 413, headers });
      }
      chunks.push(part.value);
    }
    const bytes = new Uint8Array(size);
    let offset = 0;
    for (const chunk of chunks) {
      bytes.set(chunk, offset);
      offset += chunk.length;
    }
    const data: unknown = JSON.parse(new TextDecoder().decode(bytes));
    if (!data || typeof data !== "object") throw new Error("Invalid shape");
    const value = data as Record<string, unknown>;
    if (
      Object.keys(value).some((k) => !["id", "phase", "native", "metrics"].includes(k)) ||
      typeof value.id !== "string" ||
      !/^[0-9a-f-]{36}$/.test(value.id) ||
      !["shell", "sdk", "app"].includes(String(value.phase)) ||
      typeof value.native !== "boolean" ||
      !value.metrics ||
      typeof value.metrics !== "object" ||
      Array.isArray(value.metrics)
    )
      throw new Error("Invalid shape");
    const metrics = value.metrics as Record<string, unknown>;
    for (const [key, number] of Object.entries(metrics)) {
      if (
        !keys.has(key) ||
        typeof number !== "number" ||
        !Number.isFinite(number) ||
        number < 0 ||
        number > 100_000_000
      )
        throw new Error("Invalid metric");
    }
    console.info(
      JSON.stringify({
        event: "frontend_startup_timing",
        id: value.id,
        phase: value.phase,
        native: value.native,
        metrics,
      }),
    );
    return new Response(null, { status: 204, headers });
  } catch {
    return new Response(null, { status: 400, headers });
  }
};
