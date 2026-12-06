import { test, expect } from "@playwright/test";
import { readFileSync, mkdirSync } from "node:fs";

// Fixed V3 targets. These tests never seed an account, provider output or payment.
const frontend = "https://yuristim-frontend-v3-staging.diyorbeknematov28042007.workers.dev";
const admin = "https://yuristim-admin-v3-staging.diyorbeknematov28042007.workers.dev";
const axe = readFileSync(
  new URL("../../node_modules/axe-core/axe.min.js", import.meta.url),
  "utf8",
);

for (const [surface, url, title] of [
  ["frontend", frontend, "Yuristimga xush kelibsiz"],
  ["admin", admin, "Admin Panelga kirish"],
] as const) {
  test(`${surface}: real anonymous backend, keyboard, reflow, screenshot and axe`, async ({
    page,
  }, info) => {
    const errors: string[] = [];
    page.on("pageerror", (error) => errors.push(error.message));
    await page.goto(url);
    await expect(page.getByRole("heading", { name: title })).toBeVisible();
    const account = await page.request.get(`${url}/api/v1/account`);
    expect(account.status()).toBe(401);
    await expect(page.getByText("DEVELOPMENT PREVIEW")).toHaveCount(0);
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1),
    ).toBe(true);
    await page.keyboard.press("Tab");
    await expect(page.getByRole("button", { name: "Telegram orqali kirish" })).toBeFocused();
    const directory = "evidence/stage15/browser";
    mkdirSync(directory, { recursive: true });
    await page.screenshot({
      path: `${directory}/${info.project.name}-${surface}-login.png`,
      fullPage: true,
    });
    // Browser-evaluated axe uses actual computed styles and contrast.
    await page.evaluate(axe);
    const results = await page.evaluate(async () => {
      const engine = (
        window as unknown as {
          axe: {
            run: (
              context: Document,
              options: unknown,
            ) => Promise<{ violations: Array<{ id: string; impact: string; nodes: unknown[] }> }>;
          };
        }
      ).axe;
      return engine.run(document, {
        runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"] },
      });
    });
    expect(
      results.violations.map((v) => ({ id: v.id, impact: v.impact, nodes: v.nodes.length })),
    ).toEqual([]);
    expect(errors).toEqual([]);
  });

  test(`${surface}: external origin rejected at public proxy`, async ({ request }) => {
    const response = await request.post(`${url}/api/v1/auth/web/start`, {
      headers: { origin: "https://untrusted.test" },
      data: { redirectUri: "https://untrusted.test/auth/callback" },
    });
    expect(response.status()).toBe(403);
    expect(response.headers()["cache-control"]).toContain("no-store");
  });
}

test("production bundle does not enable development fixtures and honors system dark theme", async ({
  page,
}) => {
  await page.emulateMedia({ colorScheme: "dark", reducedMotion: "reduce" });
  await page.goto(`${frontend}/?preview=synthetic`);
  await expect(page.getByRole("heading", { name: "Yuristimga xush kelibsiz" })).toBeVisible();
  await expect(page.getByText("DEVELOPMENT PREVIEW")).toHaveCount(0);
  expect(await page.locator("html").getAttribute("data-theme")).toBe("dark");
});
