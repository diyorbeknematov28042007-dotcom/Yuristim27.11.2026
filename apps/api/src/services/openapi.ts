const standardMeta = {
  type: "object",
  required: ["requestId"],
  properties: { requestId: { type: "string", format: "uuid" } },
} as const;

const errorSchema = {
  type: "object",
  required: ["success", "error", "meta"],
  properties: {
    success: { const: false },
    error: {
      type: "object",
      required: ["code", "message"],
      properties: { code: { type: "string" }, message: { type: "string" } },
    },
    meta: standardMeta,
  },
} as const;

const successEnvelope = (data: Record<string, unknown>): Record<string, unknown> => ({
  type: "object",
  required: ["success", "data", "meta"],
  properties: { success: { const: true }, data, meta: standardMeta },
});

const response = (description: string, data: Record<string, unknown>) => ({
  description,
  content: { "application/json": { schema: successEnvelope(data) } },
});

const errorResponse = (description: string) => ({
  description,
  content: { "application/json": { schema: errorSchema } },
});

export const openApiDocument = {
  openapi: "3.1.0",
  info: {
    title: "Yuristim Backend API",
    version: "0.15.0",
    description:
      "Yuristim V3 API including the TOTP-gated Stage 14 Admin Panel, existing product services and fail-closed integration boundaries.",
  },
  servers: [
    {
      url: "https://yuristim-api-v3-staging.diyorbeknematov28042007.workers.dev",
      description: "V3 staging",
    },
  ],
  paths: {
    "/health": {
      get: {
        operationId: "getHealth",
        responses: { "200": response("Worker is live", { type: "object" }) },
      },
    },
    "/ready": {
      get: {
        operationId: "getReadiness",
        responses: {
          "200": response("Dependencies are ready", { type: "object" }),
          "503": errorResponse("A dependency is unavailable"),
        },
      },
    },
    "/api/v1/status": {
      get: {
        operationId: "getPlatformStatus",
        responses: { "200": response("Platform status", { type: "object" }) },
      },
    },
    "/api/v1/admin/panel/dashboard": {
      get: {
        operationId: "getAdminDashboard",
        security: [{ cookieAuth: [] }],
        responses: {
          "200": response("Real platform metrics", { type: "object" }),
          "403": errorResponse("Admin role, permission or TOTP required"),
        },
      },
    },
    "/api/v1/admin/panel/users": {
      get: {
        operationId: "listAdminUsers",
        security: [{ cookieAuth: [] }],
        responses: {
          "200": response("Paginated user administration projection", { type: "object" }),
          "403": errorResponse("Admin permission required"),
        },
      },
    },
    "/api/v1/version": {
      get: {
        operationId: "getApiVersion",
        responses: { "200": response("API version", { type: "object" }) },
      },
    },
    "/api/v1/config/public": {
      get: {
        operationId: "getPublicConfig",
        responses: { "200": response("Safe public configuration", { type: "object" }) },
      },
    },
    "/api/v1/services": {
      get: {
        operationId: "getServices",
        parameters: [
          {
            in: "query",
            name: "locale",
            schema: { type: "string", enum: ["uz", "ru", "en"], default: "uz" },
          },
        ],
        responses: {
          "200": response("Service availability", { type: "object" }),
          "400": errorResponse("Invalid query"),
        },
      },
    },
    "/api/v1/openapi.json": {
      get: {
        operationId: "getOpenApi",
        responses: { "200": response("OpenAPI document", { type: "object" }) },
      },
    },
    "/api/v1/account": {
      get: {
        operationId: "getAccount",
        security: [{ sessionCookie: [] }, { bearerSession: [] }],
        responses: {
          "200": response("Current unified account", { type: "object" }),
          "401": errorResponse("Authentication required"),
        },
      },
    },
    "/api/v1/auth/telegram/mini-app": {
      post: {
        operationId: "authenticateTelegramMiniApp",
        responses: {
          "200": response("Authenticated Mini App session", { type: "object" }),
          "401": errorResponse("Invalid, expired or replayed initData"),
          "429": errorResponse("Authentication rate limit exceeded"),
          "503": errorResponse("Telegram credential is unavailable"),
        },
      },
    },
    "/api/v1/auth/web/start": {
      post: {
        operationId: "startTelegramWebAuthentication",
        requestBody: {
          required: false,
          content: {
            "application/json": {
              schema: {
                type: "object",
                properties: {
                  redirectUri: {
                    type: "string",
                    format: "uri",
                    description: "Exact server-allowlisted Web or Admin callback",
                  },
                },
              },
            },
          },
        },
        responses: {
          "200": response("Telegram OIDC authorization with PKCE", { type: "object" }),
          "403": errorResponse("Callback is not allowlisted"),
          "503": errorResponse("OIDC configuration is unavailable"),
        },
      },
    },
    "/api/v1/auth/web/callback": {
      post: {
        operationId: "completeTelegramWebAuthentication",
        responses: {
          "200": response("Authenticated web session", { type: "object" }),
          "401": errorResponse("Invalid Telegram authorization"),
          "403": errorResponse("State or CSRF validation failed"),
        },
      },
    },
    "/api/v1/auth/telegram/bot/session": {
      post: {
        operationId: "authenticateBotIdentity",
        description: "Trusted bot adapter request signed with timestamped HMAC.",
        responses: {
          "200": response("Authenticated bot session", { type: "object" }),
          "401": errorResponse("Invalid or replayed adapter request"),
        },
      },
    },
    "/api/v1/auth/recovery/telegram/complete": {
      post: {
        operationId: "completeTelegramRecovery",
        responses: {
          "200": response("Recovered web session", { type: "object" }),
          "401": errorResponse("Invalid, expired or consumed recovery challenge"),
        },
      },
    },
    "/api/v1/auth/logout": {
      post: {
        operationId: "logoutCurrentSession",
        security: [{ sessionCookie: [] }, { bearerSession: [] }],
        responses: {
          "200": response("Current session revoked", { type: "object" }),
          "401": errorResponse("Authentication required"),
          "403": errorResponse("CSRF validation failed"),
        },
      },
    },
    "/api/v1/account/onboarding": {
      patch: {
        operationId: "completeAccountOnboarding",
        security: [{ sessionCookie: [] }, { bearerSession: [] }],
        responses: {
          "200": response("Onboarding completed", { type: "object" }),
          "400": errorResponse("Invalid display name"),
          "401": errorResponse("Authentication required"),
        },
      },
    },
    "/api/v1/account/profile": {
      patch: {
        operationId: "updateAccountProfile",
        security: [{ sessionCookie: [] }, { bearerSession: [] }],
        responses: {
          "200": response("Profile updated", { type: "object" }),
          "400": errorResponse("Invalid profile update"),
        },
      },
    },
    "/api/v1/account/sessions": {
      get: {
        operationId: "listAccountSessions",
        security: [{ sessionCookie: [] }, { bearerSession: [] }],
        responses: { "200": response("Active account sessions", { type: "object" }) },
      },
    },
    "/api/v1/account/export": {
      post: {
        operationId: "requestAccountExport",
        security: [{ sessionCookie: [] }, { bearerSession: [] }],
        responses: {
          "202": response("Export request recorded; execution may be blocked", {
            type: "object",
          }),
        },
      },
    },
    "/api/v1/account/deletion": {
      post: {
        operationId: "requestAccountDeletion",
        security: [{ sessionCookie: [] }, { bearerSession: [] }],
        responses: {
          "202": response("Account disabled and deletion request recorded", {
            type: "object",
          }),
        },
      },
    },
    "/api/v1/account/financial-context": {
      get: {
        operationId: "getFinancialAccountContext",
        security: [{ sessionCookie: [] }, { bearerSession: [] }],
        responses: {
          "200": response("Stage 05 account eligibility contract", { type: "object" }),
        },
      },
    },
    "/api/v1/admin/auth/totp/setup": {
      post: {
        operationId: "setupAdminTotp",
        security: [{ sessionCookie: [] }, { bearerSession: [] }],
        responses: {
          "201": response("TOTP credential created for confirmation", { type: "object" }),
          "403": errorResponse("Admin role required"),
        },
      },
    },
    "/api/v1/admin/auth/context": {
      get: {
        operationId: "getAdminAuthorizationContext",
        security: [{ sessionCookie: [] }, { bearerSession: [] }],
        responses: {
          "200": response("Role and permission context", { type: "object" }),
          "403": errorResponse("Admin role and recent TOTP verification required"),
        },
      },
    },
    "/api/v1/financial/balance": {
      get: {
        operationId: "getCreditBalance",
        security: [{ sessionCookie: [] }, { bearerSession: [] }],
        responses: { "200": response("Server-authoritative credit balance", { type: "object" }) },
      },
    },
    "/api/v1/financial/ledger": {
      get: {
        operationId: "listFinancialLedger",
        security: [{ sessionCookie: [] }, { bearerSession: [] }],
        responses: { "200": response("Append-only ledger entries", { type: "object" }) },
      },
    },
    "/api/v1/financial/costs/estimate": {
      post: {
        operationId: "estimateFinancialCost",
        security: [{ sessionCookie: [] }, { bearerSession: [] }],
        responses: {
          "200": response("Versioned server-side cost estimate", { type: "object" }),
          "503": errorResponse("Cost is unknown or restricted"),
        },
      },
    },
    "/api/v1/financial/reservations": {
      post: {
        operationId: "reserveCredits",
        security: [{ sessionCookie: [] }, { bearerSession: [] }],
        parameters: [
          { in: "header", name: "Idempotency-Key", required: true, schema: { type: "string" } },
        ],
        responses: {
          "201": response("Credits reserved atomically", { type: "object" }),
          "402": errorResponse("Insufficient credits"),
          "409": errorResponse("Budget or idempotency conflict"),
        },
      },
    },
    "/api/v1/financial/payments/intents": {
      post: {
        operationId: "createPaymentIntent",
        security: [{ sessionCookie: [] }, { bearerSession: [] }],
        responses: { "403": errorResponse("Real payments are disabled") },
      },
    },
    "/api/v1/admin/financial/reconciliation": {
      post: {
        operationId: "runFinancialReconciliation",
        security: [{ sessionCookie: [] }, { bearerSession: [] }],
        responses: { "201": response("Financial reconciliation result", { type: "object" }) },
      },
    },
    "/api/v1/ai/models": {
      get: {
        operationId: "listAIModels",
        security: [{ sessionCookie: [] }, { bearerSession: [] }],
        responses: {
          "200": response("Lite and Pro availability without provider secrets", { type: "object" }),
          "401": errorResponse("Authentication required"),
        },
      },
    },
    "/api/v1/ai/conversations": {
      get: {
        operationId: "listAIConversations",
        security: [{ sessionCookie: [] }, { bearerSession: [] }],
        responses: { "200": response("Account-isolated AI conversations", { type: "object" }) },
      },
      post: {
        operationId: "createAIConversation",
        security: [{ sessionCookie: [] }, { bearerSession: [] }],
        responses: {
          "201": response("AI conversation created", { type: "object" }),
          "400": errorResponse("Invalid conversation options"),
        },
      },
    },
    "/api/v1/ai/conversations/{conversationId}/messages": {
      post: {
        operationId: "createAIMessage",
        security: [{ sessionCookie: [] }, { bearerSession: [] }],
        parameters: [
          { in: "path", name: "conversationId", required: true, schema: { type: "string" } },
          { in: "header", name: "Idempotency-Key", required: true, schema: { type: "string" } },
        ],
        responses: {
          "201": response("AI result settled against Financial Core", { type: "object" }),
          "402": errorResponse("Insufficient credits"),
          "403": errorResponse("AI execution disabled"),
          "503": errorResponse("Provider, pricing or usage unavailable"),
        },
      },
    },
    "/api/v1/ai/conversations/{conversationId}/stream": {
      post: {
        operationId: "streamAIMessage",
        security: [{ sessionCookie: [] }, { bearerSession: [] }],
        parameters: [
          { in: "path", name: "conversationId", required: true, schema: { type: "string" } },
          { in: "header", name: "Idempotency-Key", required: true, schema: { type: "string" } },
        ],
        responses: {
          "200": {
            description: "SSE stream; final event records verified provider usage and settlement",
            content: { "text/event-stream": { schema: { type: "string" } } },
          },
          "503": errorResponse("Provider or pricing unavailable"),
        },
      },
    },
    "/api/v1/ai/memory": {
      get: {
        operationId: "listAIMemories",
        security: [{ sessionCookie: [] }, { bearerSession: [] }],
        responses: { "200": response("Consent-bound memories", { type: "object" }) },
      },
      post: {
        operationId: "createAIMemory",
        security: [{ sessionCookie: [] }, { bearerSession: [] }],
        responses: {
          "201": response("Consent-bound memory created", { type: "object" }),
          "400": errorResponse("Explicit consent missing"),
        },
      },
    },
    "/api/v1/ai/documents/upload": {
      post: {
        operationId: "uploadAIDocument",
        security: [{ sessionCookie: [] }, { bearerSession: [] }],
        responses: { "403": errorResponse("Private R2 storage is unavailable") },
      },
    },
    "/api/v1/admin/ai/models": {
      get: {
        operationId: "listAdminAIModels",
        security: [{ bearerSession: [] }],
        responses: {
          "200": response("Provider model registry", { type: "object" }),
          "403": errorResponse("Admin role and recent TOTP required"),
        },
      },
    },
    "/api/v1/legal/status": {
      get: {
        operationId: "getLegalKnowledgeStatus",
        security: [{ sessionCookie: [] }, { bearerSession: [] }],
        responses: {
          "200": response("Legal source, document and search availability", { type: "object" }),
          "401": errorResponse("Authentication required"),
        },
      },
    },
    "/api/v1/legal/search": {
      get: {
        operationId: "searchVerifiedLegalKnowledge",
        security: [{ sessionCookie: [] }, { bearerSession: [] }],
        parameters: [
          { in: "query", name: "q", required: true, schema: { type: "string" } },
          { in: "query", name: "asOf", schema: { type: "string", format: "date-time" } },
          {
            in: "query",
            name: "authority",
            schema: {
              type: "string",
              enum: ["normative", "judicial_practice", "official_guidance"],
            },
          },
        ],
        responses: {
          "200": response("Verified, effective-date-filtered D1 FTS5 results", {
            type: "object",
          }),
          "400": errorResponse("Invalid search query or filter"),
          "401": errorResponse("Authentication required"),
          "429": errorResponse("Legal search rate limit exceeded"),
        },
      },
    },
    "/api/v1/legal/documents/{documentId}": {
      get: {
        operationId: "getEffectiveLegalDocumentVersion",
        security: [{ sessionCookie: [] }, { bearerSession: [] }],
        parameters: [
          { in: "path", name: "documentId", required: true, schema: { type: "string" } },
          { in: "query", name: "asOf", schema: { type: "string", format: "date-time" } },
        ],
        responses: {
          "200": response("Verified document version and provisions", { type: "object" }),
          "404": errorResponse("No verified version is effective at the requested date"),
        },
      },
    },
    "/api/v1/admin/legal/imports": {
      post: {
        operationId: "importManuallyVerifiedLegalDocument",
        security: [{ bearerSession: [] }],
        responses: {
          "201": response("Official allowlisted document imported", { type: "object" }),
          "403": errorResponse("Owner or super-admin with recent TOTP required"),
        },
      },
    },
    "/api/v1/admin/legal/reindex": {
      post: {
        operationId: "reindexLegalKnowledge",
        security: [{ bearerSession: [] }],
        responses: {
          "200": response("D1 FTS5 index rebuilt", { type: "object" }),
          "403": errorResponse("Owner or super-admin with recent TOTP required"),
        },
      },
    },
    "/api/v1/lawyers/specializations": {
      get: {
        operationId: "listLawyerSpecializations",
        parameters: [
          { in: "query", name: "locale", schema: { type: "string", enum: ["uz", "ru", "en"] } },
        ],
        responses: { "200": response("Approved 20-specialization registry", { type: "object" }) },
      },
    },
    "/api/v1/lawyers/directory": {
      get: {
        operationId: "searchLawyerDirectory",
        security: [{ sessionCookie: [] }, { bearerSession: [] }],
        responses: {
          "200": response("Verified active professionals only", { type: "object" }),
          "401": errorResponse("Authentication required"),
          "429": errorResponse("Directory rate limit exceeded"),
        },
      },
    },
    "/api/v1/lawyers/directory/{profileId}": {
      get: {
        operationId: "getPublicLawyerProfile",
        security: [{ sessionCookie: [] }, { bearerSession: [] }],
        parameters: [{ in: "path", name: "profileId", required: true, schema: { type: "string" } }],
        responses: {
          "200": response("Redacted verified professional profile", { type: "object" }),
          "404": errorResponse("Profile is not verified and active"),
        },
      },
    },
    "/api/v1/lawyers/recommendations": {
      post: {
        operationId: "recommendExistingLawyers",
        security: [{ sessionCookie: [] }, { bearerSession: [] }],
        description:
          "Registry-bound deterministic fallback; never invents professionals. AI reranking remains fail-closed.",
        responses: {
          "200": response("Existing verified professional recommendations", { type: "object" }),
        },
      },
    },
    "/api/v1/lawyers/professional/registration": {
      post: {
        operationId: "registerProfessionalProfile",
        security: [{ sessionCookie: [] }, { bearerSession: [] }],
        responses: {
          "201": response("Draft professional profile created", { type: "object" }),
          "409": errorResponse("Professional profile already exists"),
        },
      },
    },
    "/api/v1/lawyers/professional/profile": {
      get: {
        operationId: "getOwnProfessionalProfile",
        security: [{ sessionCookie: [] }, { bearerSession: [] }],
        responses: { "200": response("Private own professional profile", { type: "object" }) },
      },
      patch: {
        operationId: "updateOwnProfessionalProfile",
        security: [{ sessionCookie: [] }, { bearerSession: [] }],
        responses: {
          "200": response("Profile updated; critical changes require reverification", {
            type: "object",
          }),
        },
      },
    },
    "/api/v1/lawyers/professional/verification/submit": {
      post: {
        operationId: "submitProfessionalVerification",
        security: [{ sessionCookie: [] }, { bearerSession: [] }],
        responses: { "201": response("Manual verification case submitted", { type: "object" }) },
      },
    },
    "/api/v1/lawyers/professional/verification/documents": {
      post: {
        operationId: "uploadProfessionalVerificationDocument",
        security: [{ sessionCookie: [] }, { bearerSession: [] }],
        responses: { "403": errorResponse("Private R2 storage is unavailable") },
      },
    },
    "/api/v1/lawyers/favorites/{profileId}": {
      put: {
        operationId: "addLawyerFavorite",
        security: [{ sessionCookie: [] }, { bearerSession: [] }],
        responses: { "200": response("Favorite added idempotently", { type: "object" }) },
      },
      delete: {
        operationId: "removeLawyerFavorite",
        security: [{ sessionCookie: [] }, { bearerSession: [] }],
        responses: { "200": response("Favorite removed idempotently", { type: "object" }) },
      },
    },
    "/api/v1/lawyers/directory/{profileId}/contact": {
      post: {
        operationId: "recordLawyerContactClick",
        security: [{ sessionCookie: [] }, { bearerSession: [] }],
        parameters: [
          { in: "path", name: "profileId", required: true, schema: { type: "string" } },
          { in: "header", name: "Idempotency-Key", required: true, schema: { type: "string" } },
        ],
        responses: {
          "201": response("Contact click recorded; service not confirmed", { type: "object" }),
        },
      },
    },
    "/api/v1/lawyers/directory/{profileId}/reviews": {
      get: {
        operationId: "listLawyerReviews",
        security: [{ sessionCookie: [] }, { bearerSession: [] }],
        responses: {
          "200": response("Published reviews and professional replies", { type: "object" }),
        },
      },
      post: {
        operationId: "createLawyerReview",
        security: [{ sessionCookie: [] }, { bearerSession: [] }],
        responses: {
          "201": response("One active review created after contact evidence", { type: "object" }),
          "403": errorResponse("Self-review or missing contact evidence"),
          "409": errorResponse("Duplicate active review"),
        },
      },
    },
    "/api/v1/lawyers/complaints": {
      post: {
        operationId: "createLawyerComplaint",
        security: [{ sessionCookie: [] }, { bearerSession: [] }],
        responses: { "201": response("Moderation complaint created", { type: "object" }) },
      },
    },
    "/api/v1/lawyers/appeals": {
      post: {
        operationId: "createLawyerModerationAppeal",
        security: [{ sessionCookie: [] }, { bearerSession: [] }],
        responses: { "201": response("Professional appeal created", { type: "object" }) },
      },
    },
    "/api/v1/admin/lawyers/verifications": {
      get: {
        operationId: "listLawyerVerificationQueue",
        security: [{ bearerSession: [] }],
        responses: { "200": response("Private verification queue", { type: "object" }) },
      },
    },
    "/api/v1/admin/lawyers/moderation/actions": {
      post: {
        operationId: "moderateLawyerProfileOrReview",
        security: [{ bearerSession: [] }],
        responses: {
          "201": response("Append-only moderation action recorded", { type: "object" }),
          "403": errorResponse("RBAC and recent TOTP required"),
        },
      },
    },
    "/api/v1/research/capabilities": {
      get: {
        operationId: "getResearchCapabilities",
        security: [{ sessionCookie: [] }, { bearerSession: [] }],
        responses: {
          "200": response("Research modes, limits, sources and explicit blockers", {
            type: "object",
          }),
          "401": errorResponse("Authentication required"),
        },
      },
    },
    "/api/v1/research/projects": {
      get: {
        operationId: "listResearchProjects",
        security: [{ sessionCookie: [] }, { bearerSession: [] }],
        responses: { "200": response("Account-isolated research projects", { type: "object" }) },
      },
      post: {
        operationId: "createResearchProject",
        security: [{ sessionCookie: [] }, { bearerSession: [] }],
        responses: { "201": response("Research project created", { type: "object" }) },
      },
    },
    "/api/v1/research/projects/{projectId}": {
      get: {
        operationId: "getResearchProject",
        security: [{ sessionCookie: [] }, { bearerSession: [] }],
        responses: { "200": response("Account-owned research project", { type: "object" }) },
      },
      patch: {
        operationId: "updateResearchProject",
        security: [{ sessionCookie: [] }, { bearerSession: [] }],
        responses: { "200": response("Research project updated", { type: "object" }) },
      },
      delete: {
        operationId: "archiveResearchProject",
        security: [{ sessionCookie: [] }, { bearerSession: [] }],
        responses: { "204": { description: "Research project archived" } },
      },
    },
    "/api/v1/research/projects/{projectId}/memory": {
      get: {
        operationId: "getResearchProjectMemory",
        security: [{ sessionCookie: [] }, { bearerSession: [] }],
        responses: { "200": response("Consent-bound isolated project memory", { type: "object" }) },
      },
      put: {
        operationId: "upsertResearchProjectMemory",
        security: [{ sessionCookie: [] }, { bearerSession: [] }],
        responses: { "200": response("Project memory stored", { type: "object" }) },
      },
      delete: {
        operationId: "deleteResearchProjectMemory",
        security: [{ sessionCookie: [] }, { bearerSession: [] }],
        responses: { "204": { description: "Project memory deleted" } },
      },
    },
    "/api/v1/research/projects/{projectId}/library": {
      get: {
        operationId: "getResearchProjectLibrary",
        security: [{ sessionCookie: [] }, { bearerSession: [] }],
        responses: { "200": response("Project source library", { type: "object" }) },
      },
    },
    "/api/v1/research/projects/{projectId}/notes": {
      get: {
        operationId: "listResearchNotes",
        security: [{ sessionCookie: [] }, { bearerSession: [] }],
        responses: { "200": response("Project notes", { type: "object" }) },
      },
      post: {
        operationId: "createResearchNote",
        security: [{ sessionCookie: [] }, { bearerSession: [] }],
        responses: { "201": response("Project note created", { type: "object" }) },
      },
    },
    "/api/v1/research/folders": {
      get: {
        operationId: "listResearchFolders",
        security: [{ sessionCookie: [] }, { bearerSession: [] }],
        responses: { "200": response("Account research folders", { type: "object" }) },
      },
      post: {
        operationId: "createResearchFolder",
        security: [{ sessionCookie: [] }, { bearerSession: [] }],
        responses: { "201": response("Research folder created", { type: "object" }) },
      },
    },
    "/api/v1/research/tags": {
      get: {
        operationId: "listResearchTags",
        security: [{ sessionCookie: [] }, { bearerSession: [] }],
        responses: { "200": response("Account research tags", { type: "object" }) },
      },
      post: {
        operationId: "createResearchTag",
        security: [{ sessionCookie: [] }, { bearerSession: [] }],
        responses: { "201": response("Research tag created", { type: "object" }) },
      },
    },
    "/api/v1/research/plans": {
      post: {
        operationId: "createResearchPlan",
        security: [{ sessionCookie: [] }, { bearerSession: [] }],
        parameters: [
          { in: "header", name: "Idempotency-Key", required: true, schema: { type: "string" } },
        ],
        responses: {
          "201": response("Pro-only research plan with versioned estimate or explicit blocker", {
            type: "object",
          }),
          "403": errorResponse("Active Pro subscription required"),
        },
      },
    },
    "/api/v1/research/plans/{planId}/approve": {
      post: {
        operationId: "approveResearchBudget",
        security: [{ sessionCookie: [] }, { bearerSession: [] }],
        parameters: [
          { in: "path", name: "planId", required: true, schema: { type: "string" } },
          { in: "header", name: "Idempotency-Key", required: true, schema: { type: "string" } },
        ],
        responses: {
          "202": response("Financial reservation created and durable job queued", {
            type: "object",
          }),
          "402": errorResponse("Insufficient credits"),
          "403": errorResponse("Execution disabled or Pro required"),
          "503": errorResponse("OpenAI, pricing or durable execution unavailable"),
        },
      },
    },
    "/api/v1/research/jobs/{jobId}": {
      get: {
        operationId: "getResearchJob",
        security: [{ sessionCookie: [] }, { bearerSession: [] }],
        parameters: [{ in: "path", name: "jobId", required: true, schema: { type: "string" } }],
        responses: { "200": response("Real persisted job progress", { type: "object" }) },
      },
    },
    "/api/v1/research/jobs/{jobId}/cancel": {
      post: {
        operationId: "cancelResearchJob",
        security: [{ sessionCookie: [] }, { bearerSession: [] }],
        responses: {
          "202": response("Cancellation persisted; unused queued reservation returned", {
            type: "object",
          }),
        },
      },
    },
    "/api/v1/research/reports": {
      get: {
        operationId: "listResearchReports",
        security: [{ sessionCookie: [] }, { bearerSession: [] }],
        responses: { "200": response("Account research reports", { type: "object" }) },
      },
    },
    "/api/v1/research/reports/{reportId}": {
      get: {
        operationId: "getResearchReport",
        security: [{ sessionCookie: [] }, { bearerSession: [] }],
        responses: { "200": response("Current report version", { type: "object" }) },
      },
      patch: {
        operationId: "editResearchReport",
        security: [{ sessionCookie: [] }, { bearerSession: [] }],
        responses: { "200": response("New user-edited report version", { type: "object" }) },
      },
    },
    "/api/v1/research/reports/{reportId}/exports": {
      post: {
        operationId: "exportResearchReport",
        security: [{ sessionCookie: [] }, { bearerSession: [] }],
        responses: {
          "201": response("Inline Markdown, TXT, BibTeX or RIS export", { type: "object" }),
          "403": errorResponse("PDF and DOCX require private R2 storage"),
        },
      },
    },
    "/api/v1/research/files": {
      post: {
        operationId: "uploadResearchFiles",
        security: [{ sessionCookie: [] }, { bearerSession: [] }],
        responses: { "403": errorResponse("Private R2 storage unavailable") },
      },
    },
    "/api/v1/admin/research/status": {
      get: {
        operationId: "getAdminResearchStatus",
        security: [{ bearerSession: [] }],
        responses: {
          "200": response("Research provider, model, cost and storage status", { type: "object" }),
          "403": errorResponse("RBAC and recent TOTP required"),
        },
      },
    },
    "/api/v1/interactive/services": {
      get: {
        operationId: "listInteractiveServices",
        security: [{ sessionCookie: [] }, { bearerSession: [] }],
        responses: {
          "200": response("Eight deterministic services and verified-rule availability", {
            type: "object",
          }),
          "401": errorResponse("Authentication required"),
        },
      },
    },
    "/api/v1/interactive/parameters": {
      get: {
        operationId: "listInteractiveParameters",
        security: [{ sessionCookie: [] }, { bearerSession: [] }],
        responses: {
          "200": response("Approved BHM, MHEKM and versioned parameters", { type: "object" }),
        },
      },
    },
    "/api/v1/interactive/calculate/{service}": {
      post: {
        operationId: "calculateInteractiveService",
        security: [{ sessionCookie: [] }, { bearerSession: [] }],
        parameters: [
          { in: "path", name: "service", required: true, schema: { type: "string" } },
          { in: "header", name: "Idempotency-Key", required: true, schema: { type: "string" } },
        ],
        responses: {
          "201": response("Zero-credit deterministic result or explicit fail-closed blocker", {
            type: "object",
          }),
          "400": errorResponse("Invalid or unsafe calculation input"),
          "401": errorResponse("Authentication required"),
          "429": errorResponse("Anti-abuse limit exceeded"),
        },
      },
    },
    "/api/v1/interactive/history": {
      get: {
        operationId: "listInteractiveHistory",
        security: [{ sessionCookie: [] }, { bearerSession: [] }],
        responses: { "200": response("Account-isolated calculation history", { type: "object" }) },
      },
    },
    "/api/v1/interactive/reminders": {
      get: {
        operationId: "listInteractiveReminders",
        security: [{ sessionCookie: [] }, { bearerSession: [] }],
        responses: { "200": response("Account-isolated reminders", { type: "object" }) },
      },
      post: {
        operationId: "createInteractiveReminder",
        security: [{ sessionCookie: [] }, { bearerSession: [] }],
        responses: {
          "201": response("Reminder recorded with explicit notification-delivery state", {
            type: "object",
          }),
        },
      },
    },
    "/api/v1/admin/interactive/rules": {
      get: {
        operationId: "listAdminInteractiveRules",
        security: [{ bearerSession: [] }],
        responses: {
          "200": response("Versioned interactive rules", { type: "object" }),
          "403": errorResponse("RBAC and recent TOTP required"),
        },
      },
    },
    "/api/v1/admin/interactive/parameters": {
      get: {
        operationId: "listAdminInteractiveParameters",
        security: [{ bearerSession: [] }],
        responses: {
          "200": response("Versioned legal parameters", { type: "object" }),
          "403": errorResponse("RBAC and recent TOTP required"),
        },
      },
    },
  },
  components: {
    securitySchemes: {
      sessionCookie: {
        type: "apiKey",
        in: "cookie",
        name: "__Host-yuristim_session",
        description: "HttpOnly, Secure, SameSite=Lax Telegram-authenticated session.",
      },
      bearerSession: {
        type: "http",
        scheme: "bearer",
        bearerFormat: "opaque",
        description: "Opaque bot or trusted client session. Tokens are stored only as hashes.",
      },
    },
  },
} as const;
