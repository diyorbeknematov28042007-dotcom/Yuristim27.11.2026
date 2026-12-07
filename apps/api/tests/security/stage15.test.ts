import { SELF, env } from "cloudflare:test";
import { adminRoles, hasAdminPermission, type AdminPermission } from "@yuristim/admin";
import { generateTotpCode, proxyBrowserApi, decryptJson, sha256Hex } from "@yuristim/security";
import { describe, expect, it, vi } from "vitest";
import { bearerHeaders, createBotSession, createOwnerSession } from "../helpers/auth";

const panels: Array<[string, AdminPermission]> = [
  ["dashboard", "dashboard:read"],
  ["users", "users:read"],
  ["security/roles", "security:read"],
  ["security/overview", "security:read"],
  ["infrastructure", "infrastructure:read"],
  ["development/tracker", "development:read"],
  ["support/tickets", "support:manage"],
  ["notifications/status", "notifications:manage"],
];

describe("Stage 15 adversarial integration boundaries (synthetic local identities)", () => {
  it.each(adminRoles)(
    "enforces allowed and denied panel permissions for %s after real TOTP setup",
    async (role) => {
      const owner = await createOwnerSession(SELF);
      const user =
        role === "owner"
          ? owner
          : await createBotSession(SELF, String(930000010 + adminRoles.indexOf(role)));
      const headers = bearerHeaders(user.accessToken);
      if (role !== "owner") {
        const assign = await SELF.fetch(
          `https://example.test/api/v1/admin/panel/security/admins/${user.accountId}/roles`,
          {
            method: "PUT",
            headers: owner.headers,
            body: JSON.stringify({ roles: [role], reason: "Synthetic role matrix test" }),
          },
        );
        expect(assign.status).toBe(200);
        expect(
          (await SELF.fetch("https://example.test/api/v1/admin/panel/dashboard", { headers }))
            .status,
        ).toBe(403);
        const setup = await SELF.fetch("https://example.test/api/v1/admin/auth/totp/setup", {
          method: "POST",
          headers,
        });
        expect(setup.status).toBe(201);
        const { data } = await setup.json<{ data: { secret: string } }>();
        const code = await generateTotpCode(data.secret, Math.floor(Date.now() / 30000));
        expect(
          (
            await SELF.fetch("https://example.test/api/v1/admin/auth/totp/confirm", {
              method: "POST",
              headers,
              body: JSON.stringify({ code }),
            })
          ).status,
        ).toBe(200);
      }
      for (const [path, permission] of panels) {
        const response = await SELF.fetch(`https://example.test/api/v1/admin/panel/${path}`, {
          headers,
        });
        expect(response.status, `${role}: ${path}`).toBe(
          hasAdminPermission([role], permission) ? 200 : 403,
        );
      }
      const change = await SELF.fetch(
        "https://example.test/api/v1/admin/panel/settings/maintenance",
        {
          method: "PATCH",
          headers,
          body: JSON.stringify({ enabled: false, reason: "Synthetic matrix test reset" }),
        },
      );
      expect(change.status).toBe(role === "owner" ? 200 : 403);
    },
  );

  it("prevents Moderator revoking Owner or another admin's session", async () => {
    const owner = await createOwnerSession(SELF);
    const moderator = await createBotSession(SELF, "930000020");
    await env.DB.prepare("INSERT INTO account_roles (account_id, role) VALUES (?1, 'moderator')")
      .bind(moderator.accountId)
      .run();
    await env.DB.prepare("UPDATE auth_sessions SET admin_verified_at = ?1 WHERE account_id = ?2")
      .bind(new Date().toISOString(), moderator.accountId)
      .run();
    const session = await env.DB.prepare(
      "SELECT id FROM auth_sessions WHERE account_id = ?1 AND revoked_at IS NULL LIMIT 1",
    )
      .bind(owner.accountId)
      .first<{ id: string }>();
    const response = await SELF.fetch(
      `https://example.test/api/v1/admin/panel/users/${owner.accountId}/sessions/${session!.id}`,
      {
        method: "DELETE",
        headers: bearerHeaders(moderator.accessToken),
      },
    );
    expect(response.status).toBe(403);
    expect(
      (
        await SELF.fetch("https://example.test/api/v1/admin/panel/dashboard", {
          headers: owner.headers,
        })
      ).status,
    ).toBe(200);
  });

  it("rejects payment/prod-webhook flag activation even by Owner", async () => {
    const owner = await createOwnerSession(SELF);
    for (const key of [
      "real_payments",
      "credit_purchases",
      "pro_subscription_purchases",
      "production_telegram_webhook",
      "telegram_production_webhook",
    ]) {
      expect(
        (
          await SELF.fetch(
            `https://example.test/api/v1/admin/panel/settings/feature-flags/${key}`,
            {
              method: "PATCH",
              headers: owner.headers,
              body: JSON.stringify({ enabled: true, reason: "Synthetic guard test" }),
            },
          )
        ).status,
      ).toBe(403);
    }
    const stored = await env.DB.prepare(
      "SELECT enabled FROM feature_flags WHERE key = 'production_telegram_webhook'",
    ).first<{ enabled: number }>();
    expect(stored?.enabled).toBe(0);
  });

  it("rejects cross-origin and cross-site requests before the service binding is called", async () => {
    const fetch = vi.fn((request: Request) => Promise.resolve(new Response(request.method)));
    const api = { fetch } as unknown as Fetcher;
    for (const headers of [
      { origin: "https://evil.test" },
      { "sec-fetch-site": "cross-site" },
      { origin: "null" },
    ]) {
      expect(
        (
          await proxyBrowserApi(
            new Request("https://frontend.test/api/v1/account", { headers }),
            api,
          )
        ).status,
      ).toBe(403);
    }
    expect(fetch).not.toHaveBeenCalled();
    expect(
      (
        await proxyBrowserApi(
          new Request("https://frontend.test/api/v1/account", {
            headers: { origin: "https://frontend.test" },
          }),
          api,
        )
      ).status,
    ).toBe(200);
    expect(fetch.mock.calls[0]?.[0].headers.has("origin")).toBe(false);
  });

  it("binds OIDC redirect to an exact allowlist and encrypted state challenge", async () => {
    const reject = await SELF.fetch("https://example.test/api/v1/auth/web/start", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ redirectUri: "https://evil.test/auth/callback" }),
    });
    expect(reject.status).toBe(403);
    const response = await SELF.fetch("https://example.test/api/v1/auth/web/start", {
      method: "POST",
    });
    expect(response.status).toBe(200);
    const { data } = await response.json<{ data: { authorizationUrl: string } }>();
    const url = new URL(data.authorizationUrl);
    const challenge = await env.DB.prepare(
      "SELECT secret_ciphertext FROM auth_challenges WHERE token_hash = ?1",
    )
      .bind(await sha256Hex(url.searchParams.get("state")!))
      .first<{ secret_ciphertext: string }>();
    const stored = await decryptJson<{ redirectUri: string }>(
      challenge!.secret_ciphertext,
      "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA",
    );
    expect(stored.redirectUri).toBe(url.searchParams.get("redirect_uri"));
  });
});

describe("Stage 15 database and reconciliation guards", () => {
  it("rejects cross-account AI graph links and atomically caps Free Pro tasks", async () => {
    const user = await createBotSession(SELF, "930000030");
    const other = await createBotSession(SELF, "930000031");
    const headers = bearerHeaders(user.accessToken);
    const response = await SELF.fetch("https://example.test/api/v1/ai/conversations", {
      method: "POST",
      headers,
      body: JSON.stringify({ model: "Pro", title: "Synthetic constraints" }),
    });
    const { data: conversation } = await response.json<{ data: { id: string } }>();
    const messageId = crypto.randomUUID();
    const insertMessage = (id: string, accountId: string) =>
      env.DB.prepare(
        `INSERT INTO ai_messages
      (id, conversation_id, account_id, role, content, content_hash, status)
      VALUES (?1,?2,?3,'user','Synthetic','${"a".repeat(64)}','completed')`,
      )
        .bind(id, conversation.id, accountId)
        .run();
    await expect(insertMessage(crypto.randomUUID(), other.accountId)).rejects.toThrow(
      /ownership mismatch/,
    );
    await insertMessage(messageId, user.accountId);
    const insertRun = () =>
      env.DB.prepare(
        `INSERT INTO ai_runs
      (id,account_id,conversation_id,request_message_id,model_name,provider,provider_model_id,prompt_version_id,idempotency_key,request_hash,status)
      VALUES (?1,?2,?3,?4,'Pro','openai','synthetic','prompt-pro-legal-v1',?5,?6,'reserved')`,
      )
        .bind(
          crypto.randomUUID(),
          user.accountId,
          conversation.id,
          messageId,
          crypto.randomUUID(),
          "a".repeat(64),
        )
        .run();
    const results = await Promise.allSettled([insertRun(), insertRun()]);
    expect(results.filter((r) => r.status === "fulfilled")).toHaveLength(1);
    expect(results.filter((r) => r.status === "rejected")).toHaveLength(1);
    await expect(
      env.DB.prepare("UPDATE ai_conversations SET account_id = ?1 WHERE id = ?2")
        .bind(other.accountId, conversation.id)
        .run(),
    ).rejects.toThrow(/ownership reassignment/);
  });

  it("detects ledger/snapshot drift even when the bucket conservation constraint still balances", async () => {
    const { D1FinancialRepository } = await import("@yuristim/database");
    const user = await createBotSession(SELF, "930000032");
    const repository = new D1FinancialRepository(env.DB, {
      timeoutMs: 5000,
      signal: new AbortController().signal,
    });
    await repository.ensureWeeklyGrant(user.accountId, new Date());
    expect((await repository.reconcile(null)).status).toBe("passed");
    await env.DB.prepare(
      "UPDATE credit_buckets SET available_microcredits = available_microcredits - 1, consumed_microcredits = consumed_microcredits + 1 WHERE account_id = ?1",
    )
      .bind(user.accountId)
      .run();
    expect((await repository.reconcile(null)).status).toBe("failed");
    await env.DB.prepare(
      "UPDATE credit_buckets SET available_microcredits = available_microcredits + 1, consumed_microcredits = consumed_microcredits - 1 WHERE account_id = ?1",
    )
      .bind(user.accountId)
      .run();
    expect((await repository.reconcile(null)).status).toBe("passed");
  });
});

describe("Stage 15 concurrent 2FA and rotation", () => {
  it("consumes a TOTP step once under concurrency and clears all elevation on rotation", async () => {
    const user = await createBotSession(SELF, "930000040");
    await env.DB.prepare("INSERT INTO account_roles (account_id, role) VALUES (?1,'admin')")
      .bind(user.accountId)
      .run();
    const headers = bearerHeaders(user.accessToken);
    const setup = await SELF.fetch("https://example.test/api/v1/admin/auth/totp/setup", {
      method: "POST",
      headers,
    });
    const { data } = await setup.json<{ data: { secret: string } }>();
    const code = await generateTotpCode(data.secret, Math.floor(Date.now() / 30000));
    const confirm = () =>
      SELF.fetch("https://example.test/api/v1/admin/auth/totp/confirm", {
        method: "POST",
        headers,
        body: JSON.stringify({ code }),
      });
    expect((await Promise.all([confirm(), confirm()])).map((r) => r.status).sort()).toEqual([
      200, 401,
    ]);
    expect(
      (
        await SELF.fetch("https://example.test/api/v1/admin/auth/totp/setup", {
          method: "POST",
          headers,
        })
      ).status,
    ).toBe(201);
    expect(
      (await SELF.fetch("https://example.test/api/v1/admin/auth/context", { headers })).status,
    ).toBe(403);
  });
});
