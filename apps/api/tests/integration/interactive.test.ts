import { SELF } from "cloudflare:test";
import { describe, expect, it } from "vitest";
import { bearerHeaders, createBotSession, createOwnerSession } from "../helpers/auth";

const dataOf = async <T>(response: Response): Promise<T> =>
  (await response.json<{ data: T }>()).data;

describe("Stage 11 interactive services", () => {
  it("lists eight zero-credit deterministic services and approved parameters", async () => {
    const session = await createBotSession(SELF, "920000101");
    const headers = bearerHeaders(session.accessToken);
    const services = await SELF.fetch("https://example.test/api/v1/interactive/services", {
      headers,
    });
    expect(services.status).toBe(200);
    const body = await dataOf<{
      services: unknown[];
      pricing: { creditCost: number; freeFor: string[] };
      aiUsed: boolean;
    }>(services);
    expect(body.services).toHaveLength(8);
    expect(body).toMatchObject({
      pricing: { creditCost: 0, freeFor: ["free", "pro"] },
      aiUsed: false,
    });

    const parameters = await SELF.fetch("https://example.test/api/v1/interactive/parameters", {
      headers,
    });
    expect(parameters.status).toBe(200);
    expect(JSON.stringify(await dataOf(parameters))).toContain('"code":"BHM"');
    expect(
      JSON.stringify(
        await dataOf(
          await SELF.fetch("https://example.test/api/v1/interactive/parameters", { headers }),
        ),
      ),
    ).toContain('"code":"MHEKM"');
  });

  it("calculates alimony for Free users with zero credits and is idempotent", async () => {
    const session = await createBotSession(SELF, "920000102");
    const headers = {
      ...bearerHeaders(session.accessToken),
      "idempotency-key": "interactive-alimony-001",
    };
    const request = {
      method: "POST",
      headers,
      body: JSON.stringify({ operation: "share", monthlyIncomeUzs: "1000000", children: 1 }),
    };
    const first = await SELF.fetch(
      "https://example.test/api/v1/interactive/calculate/alimony",
      request,
    );
    expect(first.status).toBe(201);
    expect(await dataOf(first)).toMatchObject({
      status: "calculated",
      amountUzs: "360400",
      creditCost: 0,
      aiUsed: false,
    });
    const retry = await SELF.fetch(
      "https://example.test/api/v1/interactive/calculate/alimony",
      request,
    );
    expect(retry.status).toBe(200);
    expect(await dataOf(retry)).toMatchObject({ amountUzs: "360400" });

    const history = await SELF.fetch("https://example.test/api/v1/interactive/history", {
      headers: bearerHeaders(session.accessToken),
    });
    expect(history.status).toBe(200);
    expect((await dataOf<{ items: unknown[] }>(history)).items).toHaveLength(1);
  });

  it("fails closed for unseeded state-duty and fine rates", async () => {
    const session = await createBotSession(SELF, "920000103");
    for (const service of ["state_duty", "fine"]) {
      const response = await SELF.fetch(
        `https://example.test/api/v1/interactive/calculate/${service}`,
        {
          method: "POST",
          headers: {
            ...bearerHeaders(session.accessToken),
            "idempotency-key": `blocked-${service}-001`,
          },
          body: JSON.stringify({ operation: "calculate", baseAmountUzs: "1000000" }),
        },
      );
      expect(response.status).toBe(201);
      expect(await dataOf(response)).toMatchObject({
        status: "blocked",
        values: { blocker: "approved_rule_version_unavailable" },
        creditCost: 0,
      });
    }
  });

  it("does not allow a rule from another service to be selected", async () => {
    const session = await createBotSession(SELF, "920000106");
    const response = await SELF.fetch("https://example.test/api/v1/interactive/calculate/fine", {
      method: "POST",
      headers: {
        ...bearerHeaders(session.accessToken),
        "idempotency-key": "cross-service-rule-001",
      },
      body: JSON.stringify({ ruleCode: "mortgage.math", operation: "calculate" }),
    });
    expect(response.status).toBe(201);
    expect(await dataOf(response)).toMatchObject({
      status: "blocked",
      values: { blocker: "approved_rule_version_unavailable" },
    });
  });

  it("keeps reminders account-isolated and notification delivery blocked explicitly", async () => {
    const first = await createBotSession(SELF, "920000104");
    const second = await createBotSession(SELF, "920000105");
    const create = await SELF.fetch("https://example.test/api/v1/interactive/reminders", {
      method: "POST",
      headers: bearerHeaders(first.accessToken),
      body: JSON.stringify({
        title: "Synthetic deadline reminder",
        remindAt: "2026-12-30T09:00:00+05:00",
        offsetsDays: [30, 7, 3, 1, 0],
      }),
    });
    expect(create.status).toBe(201);
    expect(await dataOf(create)).toMatchObject({
      status: "blocked_notification",
      blocker: "notification_adapter_not_configured",
    });
    const other = await SELF.fetch("https://example.test/api/v1/interactive/reminders", {
      headers: bearerHeaders(second.accessToken),
    });
    expect((await dataOf<{ items: unknown[] }>(other)).items).toHaveLength(0);
  });

  it("exposes versioned rules only behind RBAC and TOTP", async () => {
    const unauthenticated = await SELF.fetch("https://example.test/api/v1/admin/interactive/rules");
    expect(unauthenticated.status).toBe(401);
    const owner = await createOwnerSession(SELF);
    const response = await SELF.fetch("https://example.test/api/v1/admin/interactive/rules", {
      headers: owner.headers,
    });
    expect(response.status).toBe(200);
    expect(JSON.stringify(await dataOf(response))).toContain('"code":"alimony.core"');
  });

  it("selects approved parameter versions by legal effective date", async () => {
    const owner = await createOwnerSession(SELF);
    const draft = await SELF.fetch(
      "https://example.test/api/v1/admin/interactive/parameters/BHM/versions",
      {
        method: "POST",
        headers: owner.headers,
        body: JSON.stringify({
          value: "500000",
          officialUrl: "https://lex.uz/docs/-8283656",
          effectiveFrom: "2027-01-01T00:00:00+05:00",
          effectiveTo: null,
          reason: "Synthetic future-version verification fixture",
        }),
      },
    );
    expect(draft.status).toBe(201);
    const { version } = await dataOf<{ version: number }>(draft);
    const approval = await SELF.fetch(
      "https://example.test/api/v1/admin/interactive/parameters/BHM/approve",
      {
        method: "POST",
        headers: owner.headers,
        body: JSON.stringify({
          version,
          reason: "Synthetic future-version approval fixture",
        }),
      },
    );
    expect(approval.status).toBe(200);

    const user = await createBotSession(SELF, "920000107");
    const headers = bearerHeaders(user.accessToken);
    const historical = await dataOf<{ parameters: Array<{ code: string; value: string }> }>(
      await SELF.fetch(
        "https://example.test/api/v1/interactive/parameters?asOf=2026-12-01T00%3A00%3A00%2B05%3A00",
        { headers },
      ),
    );
    const future = await dataOf<{ parameters: Array<{ code: string; value: string }> }>(
      await SELF.fetch(
        "https://example.test/api/v1/interactive/parameters?asOf=2027-02-01T00%3A00%3A00%2B05%3A00",
        { headers },
      ),
    );
    expect(historical.parameters.find((item) => item.code === "BHM")?.value).toBe("440000");
    expect(future.parameters.find((item) => item.code === "BHM")?.value).toBe("500000");
  });
});
