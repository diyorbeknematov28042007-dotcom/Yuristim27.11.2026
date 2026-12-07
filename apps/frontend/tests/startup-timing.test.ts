import { describe, expect, it, vi } from "vitest";
import { receiveStartupTiming } from "../startup-timing";

const until = () => String(Date.now() + 900_000);
const payload = {
  id: "9b4f3000-3333-4444-9999-000000000000",
  phase: "app",
  native: true,
  metrics: { elapsedMs: 2500, dnsMs: 0, connectMs: 100, requestWaitMs: 200 },
};
const request = (body: unknown, origin = "https://frontend.test") =>
  new Request("https://frontend.test/startup-timing", {
    method: "POST",
    headers: { origin, "content-type": "application/json", cookie: "never-log-cookie" },
    body: JSON.stringify(body),
  });

describe("bounded staging startup measurements", () => {
  it("records only allowlisted numeric measurements without browser credentials", async () => {
    const log = vi.spyOn(console, "info").mockImplementation(() => undefined);
    const response = await receiveStartupTiming(request(payload), until());
    expect(response.status).toBe(204);
    expect(log).toHaveBeenCalledOnce();
    expect(JSON.parse(String(log.mock.calls[0]?.[0]))).toMatchObject({
      event: "frontend_startup_timing",
      native: true,
      metrics: { elapsedMs: 2500 },
    });
    expect(JSON.stringify(log.mock.calls)).not.toContain("never-log-cookie");
  });
  it("rejects private fields, invalid metrics and cross-origin submissions", async () => {
    const log = vi.spyOn(console, "info").mockImplementation(() => undefined);
    expect(
      (await receiveStartupTiming(request({ ...payload, initData: "must-not-log" }), until()))
        .status,
    ).toBe(400);
    expect(
      (
        await receiveStartupTiming(
          request({ ...payload, metrics: { url: "must-not-log" } }),
          until(),
        )
      ).status,
    ).toBe(400);
    expect(
      (await receiveStartupTiming(request(payload, "https://untrusted.test"), until())).status,
    ).toBe(403);
    expect(log).not.toHaveBeenCalled();
  });
  it("accepts credential-free same-origin Fetch Metadata without relaxing cross-site denial", async () => {
    vi.spyOn(console, "info").mockImplementation(() => undefined);
    const make = (site?: string) =>
      new Request("https://frontend.test/startup-timing", {
        method: "POST",
        headers: site ? { "sec-fetch-site": site } : {},
        body: JSON.stringify(payload),
      });
    expect((await receiveStartupTiming(make("same-origin"), until())).status).toBe(204);
    expect((await receiveStartupTiming(make("cross-site"), until())).status).toBe(403);
    expect((await receiveStartupTiming(make(), until())).status).toBe(403);
  });

  it("closes ingestion when the temporary observation window expires or is absent", async () => {
    expect((await receiveStartupTiming(request(payload), undefined)).status).toBe(404);
    expect((await receiveStartupTiming(request(payload), "invalid")).status).toBe(404);
    expect((await receiveStartupTiming(request(payload), String(Date.now() - 1))).status).toBe(404);
  });
});
