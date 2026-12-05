const success = (data: unknown): Response =>
  new Response(
    JSON.stringify({ success: true, data, meta: { requestId: "development-preview" } }),
    { status: 200, headers: { "content-type": "application/json" } },
  );

const developmentPreviewEnabled =
  import.meta.env.DEV && new URLSearchParams(window.location.search).get("preview") === "synthetic";

export const isDevelopmentPreview = (): boolean => developmentPreviewEnabled;

export const installDevelopmentPreview = (): void => {
  if (!isDevelopmentPreview()) return;
  document.documentElement.classList.add("development-preview");
  if (new URLSearchParams(window.location.search).get("viewport") === "mobile") {
    document.documentElement.classList.add("mobile-preview");
  }
  const nativeFetch = window.fetch.bind(window);
  window.fetch = (input, init) => {
    const url = typeof input === "string" ? input : input instanceof URL ? input.href : input.url;
    const path = new URL(url, window.location.origin).pathname;
    if (path === "/api/v1/account")
      return Promise.resolve(
        success({
          id: "development-preview-account",
          displayName: "Preview foydalanuvchi",
          telegramDisplayName: "Preview foydalanuvchi",
          telegramUsername: null,
          status: "active",
          onboardingCompleted: true,
          settings: { locale: "uz", notificationsEnabled: false, securityAlertsEnabled: true },
          createdAt: "2026-11-29T00:00:00.000Z",
        }),
      );
    if (path === "/api/v1/config/public") return Promise.resolve(success({ capabilities: {} }));
    if (path === "/api/v1/services")
      return Promise.resolve(
        success({
          locale: "uz",
          services: [
            { id: "yuristim-ai", name: "Yuristim AI", status: "coming_soon" },
            { id: "lawyers", name: "Yurist topish", status: "available" },
            { id: "research", name: "Yuridik izlanish", status: "available" },
            { id: "interactive", name: "Interaktiv xizmatlar", status: "available" },
          ],
        }),
      );
    if (path === "/api/v1/ai/models")
      return Promise.resolve(
        success({
          models: ["Lite", "Pro"].map((name) => ({
            name,
            available: false,
            providerConfigured: false,
            pricingConfigured: false,
            streaming: true,
          })),
        }),
      );
    if (path === "/api/v1/ai/tools")
      return Promise.resolve(
        success({
          tools: [
            { key: "document_analysis", status: "blocked_storage" },
            { key: "legal_source_lookup", status: "available_verified_fts5" },
          ],
          backgroundExecution: "blocked_queue_not_authorized",
        }),
      );
    if (path === "/api/v1/ai/conversations") return Promise.resolve(success({ conversations: [] }));
    if (path === "/api/v1/lawyers/specializations")
      return Promise.resolve(
        success({
          specializations: [
            { code: "civil_law", name: "Fuqarolik huquqi" },
            { code: "labor_law", name: "Mehnat huquqi" },
          ],
        }),
      );
    if (path === "/api/v1/lawyers/directory")
      return Promise.resolve(success({ profiles: [], pagination: { limit: 20, offset: 0 } }));
    if (path === "/api/v1/research/capabilities")
      return Promise.resolve(
        success({
          activePro: false,
          execution: {
            available: false,
            featureEnabled: false,
            providerConfigured: false,
            pricingConfigured: false,
            durableExecutionConfigured: false,
          },
          infrastructure: {},
          limits: { parallelJobs: 3, fileBytes: 52_428_800, filesPerUpload: 10 },
        }),
      );
    if (path === "/api/v1/research/projects") return Promise.resolve(success({ projects: [] }));
    if (path === "/api/v1/interactive/services")
      return Promise.resolve(
        success({
          services: [],
          pricing: { creditCost: 0, freeFor: ["free", "pro"] },
          engine: "deterministic_typescript",
          aiUsed: false,
        }),
      );
    if (path === "/api/v1/financial/balance")
      return Promise.resolve(
        success({
          availableMicrocredits: 0,
          reservedMicrocredits: 0,
          availableCredits: 0,
          buckets: [],
        }),
      );
    if (path === "/api/v1/financial/subscription")
      return Promise.resolve(success({ plan: "free", active: null, queued: null }));
    if (path === "/api/v1/financial/ledger") return Promise.resolve(success({ entries: [] }));
    if (path === "/api/v1/account/sessions")
      return Promise.resolve(success({ sessions: [], currentSessionId: "development-preview" }));
    return nativeFetch(input, init);
  };
};
