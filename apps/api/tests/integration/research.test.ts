import { SELF } from "cloudflare:test";
import { describe, expect, it } from "vitest";
import { bearerHeaders, createBotSession, createOwnerSession } from "../helpers/auth";

const dataOf = async <T>(response: Response): Promise<T> =>
  (await response.json<{ data: T }>()).data;

describe("Stage 10 research engine", () => {
  it("keeps workspace account-isolated and execution prerequisites explicit", async () => {
    const first = await createBotSession(SELF, "910000101");
    const second = await createBotSession(SELF, "910000102");
    const firstHeaders = bearerHeaders(first.accessToken);
    const secondHeaders = bearerHeaders(second.accessToken);

    const capabilities = await SELF.fetch("https://example.test/api/v1/research/capabilities", {
      headers: firstHeaders,
    });
    expect(capabilities.status).toBe(200);
    expect(await dataOf<Record<string, unknown>>(capabilities)).toMatchObject({
      modes: ["source_finder", "deep_research", "academic_research"],
      activePro: false,
      limits: { concurrentJobs: 3, filesPerUpload: 10 },
      execution: {
        available: false,
        providerConfigured: false,
        durableExecutionConfigured: false,
      },
    });

    const projectResponse = await SELF.fetch("https://example.test/api/v1/research/projects", {
      method: "POST",
      headers: firstHeaders,
      body: JSON.stringify({ title: "Synthetic research project", locale: "uz" }),
    });
    expect(projectResponse.status).toBe(201);
    const project = await dataOf<{ id: string }>(projectResponse);

    const crossAccount = await SELF.fetch(
      `https://example.test/api/v1/research/projects/${project.id}`,
      { headers: secondHeaders },
    );
    expect(crossAccount.status).toBe(404);

    const freePlan = await SELF.fetch("https://example.test/api/v1/research/plans", {
      method: "POST",
      headers: { ...firstHeaders, "idempotency-key": "research-plan-free-001" },
      body: JSON.stringify({
        projectId: project.id,
        mode: "source_finder",
        topic: "Synthetic legal research",
        sourceTypes: ["legal", "academic"],
        citationStyle: "oscola",
      }),
    });
    expect(freePlan.status).toBe(403);
    expect(await freePlan.json()).toMatchObject({ error: { code: "FORBIDDEN" } });

    const owner = await createOwnerSession(SELF);
    const grant = await SELF.fetch(
      "https://example.test/api/v1/admin/financial/subscriptions/grant",
      {
        method: "POST",
        headers: { ...owner.headers, "idempotency-key": "research-pro-grant-001" },
        body: JSON.stringify({ accountId: first.accountId, plan: "pro", durationDays: 30 }),
      },
    );
    expect(grant.status).toBe(201);

    const planResponse = await SELF.fetch("https://example.test/api/v1/research/plans", {
      method: "POST",
      headers: { ...firstHeaders, "idempotency-key": "research-plan-pro-001" },
      body: JSON.stringify({
        projectId: project.id,
        mode: "deep_research",
        topic: "Synthetic comparative legal research",
        sourceTypes: ["legal", "academic"],
        citationStyle: "apa",
      }),
    });
    expect(planResponse.status).toBe(201);
    expect(await dataOf<Record<string, unknown>>(planResponse)).toMatchObject({
      approvalRequired: false,
      blocker: "verified_research_pricing_unavailable",
      plan: { status: "blocked", sourceTarget: 100 },
    });

    const upload = await SELF.fetch("https://example.test/api/v1/research/files", {
      method: "POST",
      headers: firstHeaders,
      body: "{}",
    });
    expect(upload.status).toBe(403);
    expect(await upload.json()).toMatchObject({ error: { code: "FEATURE_DISABLED" } });
  });

  it("defaults to deny without authentication", async () => {
    const response = await SELF.fetch("https://example.test/api/v1/research/capabilities");
    expect(response.status).toBe(401);
  });
});
