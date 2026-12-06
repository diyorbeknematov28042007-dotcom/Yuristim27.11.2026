import { apiRequest, ApiError, newIdempotencyKey } from "../src/lib/api";
import { describe, expect, it, vi } from "vitest";

describe("typed API client", () => {
  it("unwraps a successful envelope and keeps credentials included", async () => {
    const fetchMock = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValue(
        new Response(
          JSON.stringify({ success: true, data: { value: 7 }, meta: { requestId: "r1" } }),
          { status: 200, headers: { "content-type": "application/json" } },
        ),
      );
    await expect(apiRequest<{ value: number }>("/api/v1/test")).resolves.toEqual({ value: 7 });
    expect(fetchMock).toHaveBeenCalledWith(
      "/api/v1/test",
      expect.objectContaining({ credentials: "include", method: "GET" }),
    );
  });

  it("preserves safe backend errors and request IDs", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response(
        JSON.stringify({
          success: false,
          error: { code: "FEATURE_DISABLED", message: "Storage unavailable" },
          meta: { requestId: "safe-id" },
        }),
        { status: 503, headers: { "content-type": "application/json" } },
      ),
    );
    const error = await apiRequest("/api/v1/test").catch((value: unknown) => value);
    expect(error).toBeInstanceOf(ApiError);
    expect(error).toMatchObject({ code: "FEATURE_DISABLED", requestId: "safe-id", status: 503 });
  });

  it("creates unique idempotency keys", () => {
    expect(newIdempotencyKey()).not.toBe(newIdempotencyKey());
  });
});
