export const adminRoles = ["owner", "super_admin", "admin", "moderator", "support"] as const;
export type AdminRole = (typeof adminRoles)[number];

export const adminPermissions = [
  "dashboard:read",
  "users:read",
  "users:moderate",
  "users:sensitive_access",
  "finance:read",
  "finance:operate",
  "pricing:manage",
  "ai:read",
  "ai:manage",
  "lawyers:review",
  "research:manage",
  "interactive:manage",
  "legal:manage",
  "infrastructure:read",
  "notifications:manage",
  "support:manage",
  "security:read",
  "security:manage_roles",
  "settings:manage",
  "development:read",
] as const;
export type AdminPermission = (typeof adminPermissions)[number];

const allPermissions = [...adminPermissions] as const;

export const rolePermissions: Readonly<Record<AdminRole, readonly AdminPermission[]>> = {
  owner: allPermissions,
  super_admin: [
    "dashboard:read",
    "users:read",
    "users:moderate",
    "users:sensitive_access",
    "finance:read",
    "finance:operate",
    "ai:read",
    "ai:manage",
    "lawyers:review",
    "research:manage",
    "interactive:manage",
    "legal:manage",
    "infrastructure:read",
    "notifications:manage",
    "support:manage",
    "security:read",
    "development:read",
  ],
  admin: [
    "dashboard:read",
    "users:read",
    "users:moderate",
    "finance:read",
    "finance:operate",
    "ai:read",
    "lawyers:review",
    "research:manage",
    "interactive:manage",
    "legal:manage",
    "infrastructure:read",
    "notifications:manage",
    "support:manage",
    "security:read",
    "development:read",
  ],
  moderator: [
    "dashboard:read",
    "users:read",
    "users:moderate",
    "lawyers:review",
    "support:manage",
    "security:read",
  ],
  support: ["dashboard:read", "users:read", "support:manage"],
};

export const permissionsForRoles = (roles: readonly string[]): AdminPermission[] => {
  const permissions = new Set<AdminPermission>();
  for (const role of roles) {
    if (!adminRoles.includes(role as AdminRole)) continue;
    for (const permission of rolePermissions[role as AdminRole]) permissions.add(permission);
  }
  return [...permissions];
};

export const hasAdminPermission = (
  roles: readonly string[],
  permission: AdminPermission,
): boolean => permissionsForRoles(roles).includes(permission);

export type DevelopmentStage = {
  number: number;
  name: string;
  status: "accepted" | "in_progress" | "planned";
  pullRequest: number | null;
};

// This is a UI projection of README.md, which remains the canonical project source.
// Tests require every accepted implementation stage to keep its PR link here.
export const developmentStages: readonly DevelopmentStage[] = [
  { number: 1, name: "Project Discovery", status: "accepted", pullRequest: null },
  { number: 2, name: "Infrastructure Audit", status: "accepted", pullRequest: null },
  { number: 3, name: "Backend Foundation", status: "accepted", pullRequest: 1 },
  { number: 4, name: "Authentication & Account", status: "accepted", pullRequest: 2 },
  { number: 5, name: "Financial Core", status: "accepted", pullRequest: 3 },
  { number: 6, name: "Design System", status: "accepted", pullRequest: 4 },
  { number: 7, name: "Yuristim AI", status: "accepted", pullRequest: 5 },
  { number: 8, name: "Legal Knowledge Base", status: "accepted", pullRequest: 6 },
  { number: 9, name: "Lawyer Directory", status: "accepted", pullRequest: 7 },
  { number: 10, name: "Legal Research", status: "accepted", pullRequest: 8 },
  { number: 11, name: "Interactive Services", status: "accepted", pullRequest: 9 },
  { number: 12, name: "Web & Mini App", status: "accepted", pullRequest: 10 },
  { number: 13, name: "Telegram Bot", status: "accepted", pullRequest: 11 },
  { number: 14, name: "Admin Panel", status: "in_progress", pullRequest: null },
  { number: 15, name: "Integration & Hardening", status: "planned", pullRequest: null },
  { number: 16, name: "Production Release", status: "planned", pullRequest: null },
] as const;

export const stage15Backlog = [
  "Real Telegram Web, Mini App and bot authentication E2E with fresh credentials",
  "Approved Gemini/OpenAI credentials, pricing and provider connectivity",
  "Private R2 storage, OCR/document processing, exports and voice providers",
  "Durable Queue/Workflow research and notification execution",
  "Authorized legal corpus ingestion, Vectorize and complete legal registries",
  "Real payments remain disabled until separate Owner, legal and provider approval",
  "Cross-browser, real-device, accessibility, load, recovery and security audit",
] as const;
