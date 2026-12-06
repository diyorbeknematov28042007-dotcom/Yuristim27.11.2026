import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";

export default defineConfig({
  plugins: [react()],
  test: {
    environment: "jsdom",
    setupFiles: ["./apps/admin/tests/setup.ts"],
    include: ["apps/admin/tests/**/*.test.{ts,tsx}", "packages/admin/tests/**/*.test.ts"],
    globals: true,
  },
});
