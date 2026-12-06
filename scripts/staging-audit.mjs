import { mkdir, writeFile } from "node:fs/promises";
import { performance } from "node:perf_hooks";

const api = "https://yuristim-api-v3-staging.diyorbeknematov28042007.workers.dev";
const checks = [
  ["/health", 200],
  ["/ready", 200],
  ["/api/v1/version", 200],
  ["/api/v1/openapi.json", 200],
  ["/api/v1/services", 200],
  ["/api/v1/account", 401],
  ["/api/v1/admin/panel/dashboard", 401],
  ["/api/v1/financial/balance", 401],
  ["/api/v1/ai/models", 401],
  ["/api/v1/research/capabilities", 401],
  ["/api/v1/interactive/services", 401],
  ["/api/v1/lawyers/directory", 401],
  ["/api/v1/legal/status", 401],
  ["/stage15-missing", 404],
];
const results = [];
for (const [path, status] of checks) {
  const start = performance.now();
  const response = await fetch(api + path, { signal: globalThis.AbortSignal.timeout(15000) });
  const body = await response.json();
  results.push({
    path,
    status: response.status,
    expected: status,
    passed: response.status === status,
    durationMs: Math.round(performance.now() - start),
    ...(path === "/api/v1/version" ? { version: body.data } : {}),
    noStore: response.headers.get("cache-control")?.includes("no-store") === true,
  });
}
const latencies = [];
// Bounded staging smoke: 24 requests, concurrency 4. This is not a capacity test.
for (let batch = 0; batch < 6; batch++) {
  const points = await Promise.all(
    Array.from({ length: 4 }, async () => {
      const start = performance.now();
      const response = await fetch(api + "/health", {
        signal: globalThis.AbortSignal.timeout(15000),
      });
      await response.arrayBuffer();
      return { ms: performance.now() - start, status: response.status };
    }),
  );
  latencies.push(...points);
}
const sorted = latencies.map((x) => x.ms).sort((a, b) => a - b);
const report = {
  checkedAt: new Date().toISOString(),
  scope: "real V3 staging public/anonymous checks; no authenticated Telegram or AI success claim",
  results,
  healthSmoke: {
    requests: 24,
    concurrency: 4,
    failures: latencies.filter((x) => x.status !== 200).length,
    p50Ms: Math.round(sorted[Math.ceil(sorted.length * 0.5) - 1]),
    p95Ms: Math.round(sorted[Math.ceil(sorted.length * 0.95) - 1]),
    maxMs: Math.round(sorted.at(-1)),
  },
  limitations: [
    "No provider latency, CPU/memory measurement, authenticated load or real Telegram E2E",
    "Network timings include this executor's proxy path",
  ],
};
await mkdir("evidence/stage15", { recursive: true });
await writeFile("evidence/stage15/staging-results.json", JSON.stringify(report, null, 2) + "\n");
console.log(
  JSON.stringify({
    passed: results.filter((x) => x.passed).length,
    total: results.length,
    healthSmoke: report.healthSmoke,
  }),
);
if (results.some((x) => !x.passed) || report.healthSmoke.failures) process.exitCode = 1;
