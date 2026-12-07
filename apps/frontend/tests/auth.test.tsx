import { StrictMode } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { AuthBoundary } from "../src/components/auth";
import { ApiError, frontendApi, type Account } from "../src/lib/api";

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
    const accountRequest = vi.spyOn(frontendApi, "account").mockImplementation(() => {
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
        return Promise.resolve({
          onboardingRequired: false,
          expiresAt: "2026-12-08T00:00:00Z",
          account,
        });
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
    expect(accountRequest).not.toHaveBeenCalled();
  });
  it("verifies the current native identity before showing an account cached by another Telegram profile", async () => {
    window.Telegram = {
      WebApp: { initData: "synthetic-current-profile", ready: vi.fn(), expand: vi.fn() },
    };
    const current: Account = {
      id: "current",
      displayName: "Current profile",
      telegramDisplayName: null,
      telegramUsername: null,
      status: "active",
      onboardingCompleted: true,
      settings: { locale: "uz", notificationsEnabled: true, securityAlertsEnabled: true },
      createdAt: "2026-12-08T00:00:00Z",
    };
    const client = new QueryClient();
    client.setQueryData(["account"], {
      ...current,
      id: "previous",
      displayName: "Previous profile",
    });
    const accountRequest = vi.spyOn(frontendApi, "account");
    let complete = () => {};
    const login = vi.spyOn(frontendApi, "miniAppLogin").mockImplementation(
      () =>
        new Promise((resolve) => {
          complete = () =>
            resolve({
              account: current,
              onboardingRequired: false,
              expiresAt: "2026-12-09T00:00:00Z",
            });
        }),
    );
    render(
      <StrictMode>
        <QueryClientProvider client={client}>
          <AuthBoundary>{(account) => <p>{account.displayName}</p>}</AuthBoundary>
        </QueryClientProvider>
      </StrictMode>,
    );
    expect(screen.queryByText("Previous profile")).not.toBeInTheDocument();
    await waitFor(() => expect(login).toHaveBeenCalledTimes(1));
    complete();
    expect(await screen.findByText("Current profile")).toBeInTheDocument();
    expect(screen.queryByText("Previous profile")).not.toBeInTheDocument();
    expect(accountRequest).not.toHaveBeenCalled();
  });
});
