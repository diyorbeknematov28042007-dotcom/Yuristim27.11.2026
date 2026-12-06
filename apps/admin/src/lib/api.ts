export type ApiFailure = {
  success: false;
  error: { code: string; message: string; details?: unknown };
  meta: { requestId: string };
};
type ApiSuccess<T> = { success: true; data: T; meta: { requestId: string } };

export class ApiError extends Error {
  constructor(
    message: string,
    readonly code: string,
    readonly status: number,
    readonly requestId: string | null,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

const csrfCookie = (): string | undefined => {
  const prefix = "__Host-yuristim_csrf=";
  const item = document.cookie
    .split(";")
    .map((value) => value.trim())
    .find((value) => value.startsWith(prefix));
  return item === undefined ? undefined : decodeURIComponent(item.slice(prefix.length));
};

export const apiRequest = async <T>(path: string, init: RequestInit = {}): Promise<T> => {
  const method = (init.method ?? "GET").toUpperCase();
  const headers = new Headers(init.headers);
  if (init.body !== undefined && !headers.has("content-type"))
    headers.set("content-type", "application/json");
  const csrf = csrfCookie();
  if (!["GET", "HEAD", "OPTIONS"].includes(method) && csrf !== undefined)
    headers.set("x-csrf-token", csrf);
  const response = await fetch(path, { ...init, method, headers, credentials: "include" });
  let payload: ApiSuccess<T> | ApiFailure;
  try {
    payload = await response.json<ApiSuccess<T> | ApiFailure>();
  } catch {
    throw new ApiError(
      "Serverdan noto‘g‘ri javob olindi",
      "INVALID_RESPONSE",
      response.status,
      null,
    );
  }
  if (!response.ok || !payload.success) {
    const failure = payload as ApiFailure;
    throw new ApiError(
      failure.error.message,
      failure.error.code,
      response.status,
      failure.meta?.requestId ?? null,
    );
  }
  return payload.data;
};

export type AdminContext = {
  accountId: string;
  roles: string[];
  permissions: string[];
  totpVerifiedAt: string;
};

export type Dashboard = {
  generatedAt: string;
  users: {
    total: number;
    dailyActive: number;
    weeklyActive: number;
    monthlyActive: number;
    newToday: number;
    free: number;
    pro: number;
  };
  ai: { requests: number; errorsLast24Hours: number };
  finance: {
    creditsGrantedMicrocredits: number;
    creditsConsumedMicrocredits: number;
    directApiCostMicroUzs: number;
    revenueUzs: number;
    infrastructureCostUzs: number | null;
  };
  health: {
    database: string;
    securityAlertsLast24Hours: number;
    researchErrorsLast24Hours: number;
  };
  activity: Array<{ day: string; newUsers: number; aiRequests: number; sessions: number }>;
  platforms: Array<{ platform: string; sessions: number }>;
};

export type AdminUser = {
  id: string;
  displayName: string;
  telegramUsername: string | null;
  status: string;
  onboardingCompleted: boolean;
  locale: string;
  plan: "free" | "pro";
  balanceMicrocredits: number;
  roles: string[];
  createdAt: string;
  lastAuthenticatedAt: string;
};

export type AdminUserProfile = {
  id: string;
  displayName: string | null;
  telegramDisplayName: string | null;
  telegramUsername: string | null;
  telegramUserId: string;
  sensitiveIdentityRevealed: boolean;
  status: string;
  locale: string;
  roles: string[];
  balanceMicrocredits: number;
  createdAt: string;
  lastAuthenticatedAt: string;
  sessions: Array<{
    id: string;
    platform: string;
    device_name: string | null;
    last_seen_at: string;
    revoked_at: string | null;
  }>;
  ledger: Array<{
    id: string;
    entry_type: string;
    available_delta: number;
    description: string | null;
    created_at: string;
  }>;
};

export const adminApi = {
  context: () => apiRequest<AdminContext>("/api/v1/admin/auth/context"),
  dashboard: () => apiRequest<Dashboard>("/api/v1/admin/panel/dashboard"),
  users: (query: string) =>
    apiRequest<{ total: number; users: AdminUser[] }>(`/api/v1/admin/panel/users?${query}`),
  user: (accountId: string, grantId?: string) =>
    apiRequest<AdminUserProfile>(
      `/api/v1/admin/panel/users/${accountId}${
        grantId === undefined ? "" : `?sensitiveAccessGrant=${encodeURIComponent(grantId)}`
      }`,
    ),
  grantSensitiveAccess: (accountId: string, reason: string) =>
    apiRequest<{ id: string; expiresAt: string }>("/api/v1/admin/panel/users/sensitive-access", {
      method: "POST",
      body: JSON.stringify({
        accountId,
        scope: "telegram_identity",
        reason,
        durationMinutes: 15,
      }),
    }),
  updateUserStatus: (accountId: string, status: string, reason: string) =>
    apiRequest(`/api/v1/admin/panel/users/${accountId}/status`, {
      method: "PATCH",
      body: JSON.stringify({ status, reason }),
    }),
  revokeUserSession: (accountId: string, sessionId: string) =>
    apiRequest(`/api/v1/admin/panel/users/${accountId}/sessions/${sessionId}`, {
      method: "DELETE",
    }),
  generic: <T>(path: string) => apiRequest<T>(path),
  webLoginStart: () =>
    apiRequest<{ authorizationUrl: string }>("/api/v1/auth/web/start", {
      method: "POST",
      body: JSON.stringify({ redirectUri: `${window.location.origin}/auth/callback` }),
    }),
  webLoginComplete: (code: string, state: string) =>
    apiRequest("/api/v1/auth/web/callback", {
      method: "POST",
      body: JSON.stringify({
        code,
        state,
        deviceName: `Yuristim Admin — ${navigator.userAgent.slice(0, 96)}`,
      }),
    }),
  verifyTotp: (code: string) =>
    apiRequest("/api/v1/admin/auth/totp/verify", {
      method: "POST",
      body: JSON.stringify({ code }),
    }),
  setupTotp: () =>
    apiRequest<{ secret: string; otpauthUri: string }>("/api/v1/admin/auth/totp/setup", {
      method: "POST",
    }),
  confirmTotp: (code: string) =>
    apiRequest("/api/v1/admin/auth/totp/confirm", {
      method: "POST",
      body: JSON.stringify({ code }),
    }),
};
