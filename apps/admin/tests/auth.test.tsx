import { StrictMode } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter } from "react-router-dom";
import { render, waitFor, screen } from "@testing-library/react";
import { describe, it, expect, vi } from "vitest";
import { AdminAuthBoundary } from "../src/components/auth";
import { adminApi, ApiError } from "../src/lib/api";

// Synthetic client fixture checks replay-safe UI lifecycle, not real Telegram login.
describe("admin OIDC callback lifecycle", () => {
  it("exchanges the code once in StrictMode and refreshes cached unauthenticated context", async () => {
    window.history.replaceState(
      null,
      "",
      "/auth/callback?code=synthetic-code&state=synthetic-state",
    );
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    client.setQueryData(["admin-context"], null);
    const context = vi
      .spyOn(adminApi, "context")
      .mockRejectedValueOnce(new ApiError("Sign in", "UNAUTHORIZED", 401, null))
      .mockResolvedValue({
        accountId: "synthetic",
        roles: ["owner"],
        permissions: [],
        totpVerifiedAt: "synthetic",
      });
    const complete = vi.spyOn(adminApi, "webLoginComplete").mockResolvedValue({});
    render(
      <StrictMode>
        <QueryClientProvider client={client}>
          <BrowserRouter>
            <AdminAuthBoundary>{() => <h1>Protected test page</h1>}</AdminAuthBoundary>
          </BrowserRouter>
        </QueryClientProvider>
      </StrictMode>,
    );
    await waitFor(() => expect(complete).toHaveBeenCalledTimes(1));
    await waitFor(() => expect(context.mock.calls.length).toBeGreaterThanOrEqual(2));
    await waitFor(() =>
      expect(screen.getByRole("heading", { name: "Protected test page" })).toBeVisible(),
    );
    window.history.replaceState(null, "", "/");
  });
});
