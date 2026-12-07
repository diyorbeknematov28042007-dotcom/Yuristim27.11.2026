import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

export default defineConfig({
  plugins: [react(), tailwindcss()],
  build: { target: "es2022", sourcemap: false },
  server: {
    port: 4175,
    strictPort: true,
    proxy: {
      "/api": {
        target:
          process.env.VITE_API_PROXY_TARGET ??
          "https://yuristim-api-v3-staging.diyorbeknematov28042007.workers.dev",
        changeOrigin: true,
        configure: (proxy) => {
          proxy.on("proxyReq", (proxyRequest) => proxyRequest.removeHeader("origin"));
        },
      },
    },
  },
  preview: { port: 4175, strictPort: true },
});
