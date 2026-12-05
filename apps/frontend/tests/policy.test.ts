import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

describe("frontend policy boundaries", () => {
  const shell = readFileSync(`${process.cwd()}/apps/frontend/src/components/shell.tsx`, "utf8");
  const auth = readFileSync(`${process.cwd()}/apps/frontend/src/components/auth.tsx`, "utf8");
  const worker = readFileSync(`${process.cwd()}/apps/frontend/worker.ts`, "utf8");

  it("has no global bottom navigation or password login", () => {
    expect(shell).not.toContain("BottomNavigation");
    expect(auth).not.toContain('type="password"');
  });

  it("keeps the browser on same-origin API and proxies through a service binding", () => {
    expect(worker).toContain('url.pathname.startsWith("/api/")');
    expect(worker).toContain('headers.delete("origin")');
    expect(worker).toContain("env.API.fetch(new Request(request, { headers }))");
    expect(worker).not.toMatch(/api[_-]?key|secret/i);
  });
});
