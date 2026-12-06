import { apiRequest, ApiError } from "../src/lib/api";
import { afterEach, describe, expect, it, vi } from "vitest";

describe("admin API client", () => {
  afterEach(() => vi.restoreAllMocks());

  it("uses same-origin credentials and unwraps safe envelopes", async () => {
    const fetchMock = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValue(
        new Response(
          JSON.stringify({ success: true, data: { total: 7 }, meta: { requestId: "r1" } }),
          { status: 200 },
        ),
      );
    await expect(apiRequest<{ total: number }>("/api/v1/admin/panel/dashboard")).resolves.toEqual({
      total: 7,
    });
    expect(fetchMock).toHaveBeenCalledWith(
      "/api/v1/admin/panel/dashboard",
      expect.objectContaining({ credentials: "include", method: "GET" }),
    );
  });

  it("preserves backend permission failures and request IDs", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response(
        JSON.stringify({
          success: false,
          error: { code: "FORBIDDEN", message: "TOTP required" },
          meta: { requestId: "safe-1" },
        }),
        { status: 403 },
      ),
    );
    const error = await apiRequest("/api/v1/admin/auth/context").catch((value: unknown) => value);
    expect(error).toBeInstanceOf(ApiError);
    expect(error).toMatchObject({ code: "FORBIDDEN", status: 403, requestId: "safe-1" });
  });
});
