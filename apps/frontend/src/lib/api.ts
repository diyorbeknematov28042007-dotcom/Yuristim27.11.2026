export type ApiFailure = {
  success: false;
  error: { code: string; message: string; details?: unknown };
  meta: { requestId: string };
};

type ApiSuccess<T> = { success: true; data: T; meta: { requestId: string } };

export class ApiError extends Error {
  readonly code: string;
  readonly requestId: string | null;
  readonly status: number;

  constructor(message: string, code: string, status: number, requestId: string | null) {
    super(message);
    this.name = "ApiError";
    this.code = code;
    this.status = status;
    this.requestId = requestId;
  }
}

const csrfCookie = (): string | undefined => {
  const item = document.cookie
    .split(";")
    .map((value) => value.trim())
    .find((value) => value.startsWith("__Host-yuristim_csrf="));
  return item === undefined ? undefined : decodeURIComponent(item.split("=").slice(1).join("="));
};

const isMutation = (method: string): boolean => !["GET", "HEAD", "OPTIONS"].includes(method);

export const apiRequest = async <T>(
  path: string,
  init: RequestInit & { idempotencyKey?: string } = {},
): Promise<T> => {
  const method = (init.method ?? "GET").toUpperCase();
  const headers = new Headers(init.headers);
  if (init.body !== undefined && !headers.has("content-type")) {
    headers.set("content-type", "application/json");
  }
  const csrf = csrfCookie();
  if (isMutation(method) && csrf !== undefined) headers.set("x-csrf-token", csrf);
  if (init.idempotencyKey !== undefined) headers.set("idempotency-key", init.idempotencyKey);

  let response: Response;
  try {
    const timeout = AbortSignal.timeout(15_000);
    response = await fetch(path, {
      ...init,
      method,
      headers,
      credentials: "include",
      signal: init.signal == null ? timeout : AbortSignal.any([init.signal, timeout]),
    });
  } catch (error) {
    if (init.signal?.aborted) throw error;
    throw new ApiError(
      "Server bilan bog‘lanib bo‘lmadi. Qayta urinib ko‘ring.",
      "SERVICE_UNAVAILABLE",
      0,
      null,
    );
  }

  if (response.status === 204) return undefined as T;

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
      failure.error?.message ?? "So‘rov bajarilmadi",
      failure.error?.code ?? "REQUEST_FAILED",
      response.status,
      failure.meta?.requestId ?? null,
    );
  }
  return payload.data;
};

export const newIdempotencyKey = (): string => crypto.randomUUID();

export type Locale = "uz" | "ru" | "en";
export type CapabilityStatus = "available" | "coming_soon" | "disabled";

export type PublicConfig = {
  capabilities: Record<string, boolean>;
  supportedLocales?: Locale[];
};

export type ServiceRecord = { id: string; name: string; status: CapabilityStatus };

export type Account = {
  id: string;
  displayName: string | null;
  telegramDisplayName: string | null;
  telegramUsername: string | null;
  status: string;
  onboardingCompleted: boolean;
  settings: {
    locale: Locale;
    notificationsEnabled: boolean;
    securityAlertsEnabled: boolean;
  };
  createdAt: string;
};

export const frontendApi = {
  publicConfig: () => apiRequest<PublicConfig>("/api/v1/config/public"),
  services: (locale: Locale) =>
    apiRequest<{ locale: Locale; services: ServiceRecord[] }>(`/api/v1/services?locale=${locale}`),
  account: () => apiRequest<Account>("/api/v1/account"),
  onboarding: (displayName: string) =>
    apiRequest<{ displayName: string; onboardingCompleted: boolean }>(
      "/api/v1/account/onboarding",
      {
        method: "PATCH",
        body: JSON.stringify({ displayName }),
      },
    ),
  miniAppLogin: (initData: string, deviceName: string) =>
    apiRequest<{ onboardingRequired: boolean; expiresAt: string; account: Account }>(
      "/api/v1/auth/telegram/mini-app",
      { method: "POST", body: JSON.stringify({ initData, deviceName }) },
    ),
  webLoginStart: () =>
    apiRequest<{ authorizationUrl: string; expiresAt: string }>("/api/v1/auth/web/start", {
      method: "POST",
      body: JSON.stringify({ redirectUri: `${window.location.origin}/auth/callback` }),
    }),
  webLoginComplete: (code: string, state: string) =>
    apiRequest<{ onboardingRequired: boolean; expiresAt: string }>("/api/v1/auth/web/callback", {
      method: "POST",
      body: JSON.stringify({ code, state, deviceName: navigator.userAgent.slice(0, 128) }),
    }),
  logout: () => apiRequest<{ loggedOut: true }>("/api/v1/auth/logout", { method: "POST" }),
};

export const errorMessage = (
  error: unknown,
): { title: string; detail: string; requestId?: string } => {
  if (error instanceof ApiError) {
    const title =
      error.code === "FEATURE_DISABLED"
        ? "Hozircha mavjud emas"
        : error.code === "SERVICE_UNAVAILABLE"
          ? "Xizmat vaqtincha ishlamayapti"
          : error.code === "UNAUTHORIZED"
            ? "Kirish talab qilinadi"
            : "So‘rov bajarilmadi";
    return {
      title,
      detail: error.message,
      ...(error.requestId === null ? {} : { requestId: error.requestId }),
    };
  }
  return { title: "Kutilmagan xatolik", detail: "Xavfsiz tarzda qayta urinib ko‘ring." };
};
