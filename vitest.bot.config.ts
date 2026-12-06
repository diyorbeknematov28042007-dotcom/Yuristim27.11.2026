import path from "node:path";
import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    environment: "node",
    include: [
      path.resolve(import.meta.dirname, "packages/bot/tests/**/*.test.ts"),
      path.resolve(import.meta.dirname, "apps/bot/tests/**/*.test.ts"),
    ],
    testTimeout: 10_000,
    reporters: ["default"],
  },
});
