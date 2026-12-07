import { StrictMode } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { AuthBoundary } from "../src/components/auth";
import { ApiError, frontendApi } from "../src/lib/api";

afterEach(() => {
  delete window.Telegram;
});

describe("native Telegram login recovery", () => {
  it("offers retry and explicit Telegram login after a rejected initData exchange", async () => {
    window.Telegram = {
      WebApp: { initData: "synthetic-context", ready: vi.fn(), expand: vi.fn() },
    };
    const account = {
      id: "synthetic-account",
      displayName: "Synthetic",
      telegramDisplayName: "Synthetic",
      telegramUsername: null,
      status: "active",
      onboardingCompleted: true,
      settings: { locale: "uz" as const, notificationsEnabled: true, securityAlertsEnabled: true },
      createdAt: "2026-12-07T00:00:00Z",
    };
    let authenticated = false;
    vi.spyOn(frontendApi, "account").mockImplementation(() => {
      if (!authenticated)
        return Promise.reject(
          new ApiError("Authentication required", "UNAUTHORIZED", 401, "synthetic-get"),
        );
      return Promise.resolve(account);
    });
    const login = vi
      .spyOn(frontendApi, "miniAppLogin")
      .mockRejectedValueOnce(
        new ApiError("Invalid Telegram signature", "UNAUTHORIZED", 401, "synthetic-post"),
      )
      .mockImplementationOnce(() => {
        authenticated = true;
        return Promise.resolve({ onboardingRequired: false, expiresAt: "2026-12-08T00:00:00Z" });
      });
    const webStart = vi
      .spyOn(frontendApi, "webLoginStart")
      .mockRejectedValue(
        new ApiError("Temporary OIDC failure", "SERVICE_UNAVAILABLE", 503, "synthetic-oidc"),
      );
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    render(
      <StrictMode>
        <QueryClientProvider client={client}>
          <AuthBoundary>{(current) => <p>Account: {current.displayName}</p>}</AuthBoundary>
        </QueryClientProvider>
      </StrictMode>,
    );
    expect(await screen.findByText("Invalid Telegram signature")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Telegram orqali kirish" })).toBeEnabled();
    expect(screen.getByText("Xato raqami: synthetic-post")).toBeInTheDocument();
    expect(login).toHaveBeenCalledTimes(1);
    fireEvent.click(screen.getByRole("button", { name: "Telegram orqali kirish" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Temporary OIDC failure");
    expect(webStart).toHaveBeenCalledTimes(1);
    fireEvent.click(screen.getByRole("button", { name: "Qayta urinish" }));
    await waitFor(() => expect(screen.getByText("Account: Synthetic")).toBeInTheDocument());
    expect(login).toHaveBeenCalledTimes(2);
  });
});
