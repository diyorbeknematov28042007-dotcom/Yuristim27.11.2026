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
  try {
    const response = await fetch(api + path, { signal: globalThis.AbortSignal.timeout(15000) });
    const body = await response.json();
    const noStore = response.headers.get("cache-control")?.includes("no-store") === true;
    const validEnvelope =
      typeof body.success === "boolean" && typeof body.meta?.requestId === "string";
    const expectedCommit = process.env.EXPECTED_STAGING_SHA;
    const versionMatches =
      path !== "/api/v1/version" || !expectedCommit || body.data?.commit === expectedCommit;
    results.push({
      path,
      status: response.status,
      expected: status,
      passed: response.status === status && noStore && validEnvelope && versionMatches,
      durationMs: Math.round(performance.now() - start),
      ...(path === "/api/v1/version" ? { version: body.data, versionMatches } : {}),
      noStore,
      validEnvelope,
    });
  } catch {
    // Retain a failed check while continuing independent checks; never store response bodies.
    results.push({ path, expected: status, passed: false, error: "network_or_invalid_json" });
  }
}
const surfaces = [];
for (const name of ["frontend", "admin"]) {
  const url = `https://yuristim-${name}-v3-staging.diyorbeknematov28042007.workers.dev`;
  try {
    const response = await fetch(url, { signal: globalThis.AbortSignal.timeout(15000) });
    const html = await response.text();
    const csp = response.headers.get("content-security-policy");
    const noStore = response.headers.get("cache-control")?.includes("no-store") === true;
    const hasModule = /<script[^>]+type="module"[^>]+src="\/assets\//.test(html);
    const secureHeaders =
      csp?.includes("object-src 'none'") === true &&
      response.headers.get("x-content-type-options") === "nosniff" &&
      response.headers.get("referrer-policy") === "no-referrer";
    surfaces.push({
      name,
      url,
      status: response.status,
      hasModule,
      noStore,
      secureHeaders,
      passed: response.status === 200 && hasModule && noStore && secureHeaders,
    });
  } catch {
    surfaces.push({ name, url, passed: false, error: "network_failure" });
  }
}
const latencies = [];
// Bounded staging smoke: 24 requests, concurrency 4. This is not a capacity test.
for (let batch = 0; batch < 6; batch++) {
  const points = await Promise.all(
    Array.from({ length: 4 }, async () => {
      const start = performance.now();
      try {
        const response = await fetch(api + "/health", {
          signal: globalThis.AbortSignal.timeout(15000),
        });
        await response.arrayBuffer();
        return { ms: performance.now() - start, status: response.status };
      } catch {
        return { ms: performance.now() - start, status: 0 };
      }
    }),
  );
  latencies.push(...points);
}
const sorted = latencies.map((x) => x.ms).sort((a, b) => a - b);
const report = {
  checkedAt: new Date().toISOString(),
  scope: "real V3 staging public/anonymous checks; no authenticated Telegram or AI success claim",
  results,
  surfaces,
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
    surfacesPassed: surfaces.filter((x) => x.passed).length,
    healthSmoke: report.healthSmoke,
  }),
);
if (
  results.some((x) => !x.passed) ||
  surfaces.some((x) => !x.passed) ||
  report.healthSmoke.failures
)
  process.exitCode = 1;
