import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

describe("admin application policy boundaries", () => {
  const auth = readFileSync(`${process.cwd()}/apps/admin/src/components/auth.tsx`, "utf8");
  const worker = readFileSync(`${process.cwd()}/apps/admin/worker.ts`, "utf8");
  const routes = readFileSync(`${process.cwd()}/apps/api/src/routes/admin-panel.ts`, "utf8");

  it("uses Telegram plus mandatory server-verified TOTP and no password field", () => {
    expect(auth).toContain("adminApi.webLoginStart");
    expect(auth).toContain("adminApi.verifyTotp");
    expect(auth).not.toContain('type="password"');
  });

  it("keeps the browser on the same-origin API service binding", () => {
    expect(worker).toContain('url.pathname.startsWith("/api/")');
    expect(worker).toContain("proxyBrowserApi(request, env.API)");
    expect(worker).not.toMatch(/api[_-]?key|secret/i);
  });

  it("never offers Owner role assignment and requires time-bounded sensitive access", () => {
    expect(routes).toContain('z.enum(["super_admin", "admin", "moderator", "support"])');
    expect(routes).toContain("durationMinutes");
    expect(routes).toContain("hasSensitiveAccess");
  });
});
