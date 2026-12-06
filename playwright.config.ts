import { defineConfig } from "@playwright/test";
import serverlessChromium from "@sparticuz/chromium";

const useServerless = process.env.PLAYWRIGHT_SERVERLESS === "1";
export default defineConfig({
  testDir: "./tests/e2e",
  timeout: 30_000,
  retries: 0,
  workers: 1,
  reporter: [["list"], ["json", { outputFile: "test-results/browser-results.json" }]],
  use: {
    browserName: "chromium",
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
