import { defineConfig } from "@playwright/test";
import serverlessChromium from "@sparticuz/chromium";

const useServerless = process.env.PLAYWRIGHT_SERVERLESS === "1";
// Playwright's browser and request context do not inherit Node's environment proxy.
// Keep this opt-in so CI and ordinary development retain their normal network path.
const proxyUrl = process.env.PLAYWRIGHT_PROXY;
const proxy = proxyUrl ? new URL(proxyUrl) : undefined;
export default defineConfig({
  testDir: "./tests/e2e",
  timeout: 30_000,
  retries: 0,
  workers: 1,
  reporter: [["list"], ["json", { outputFile: "test-results/browser-results.json" }]],
  use: {
    browserName: "chromium",
    ...(proxy
      ? {
          proxy: {
            server: proxy.origin,
            ...(proxy.username ? { username: decodeURIComponent(proxy.username) } : {}),
            ...(proxy.password ? { password: decodeURIComponent(proxy.password) } : {}),
          },
        }
      : {}),
    launchOptions: useServerless
      ? {
          executablePath: await serverlessChromium.executablePath(),
          args: serverlessChromium.args,
        }
      : {},
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
  },
  projects: [
    { name: "desktop", use: { viewport: { width: 1440, height: 1000 } } },
    { name: "tablet", use: { viewport: { width: 768, height: 1024 } } },
    {
      name: "mobile",
      use: { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true },
    },
    { name: "reflow", use: { viewport: { width: 320, height: 800 } } },
  ],
});
