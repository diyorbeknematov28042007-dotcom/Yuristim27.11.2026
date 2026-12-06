import { SELF, env } from "cloudflare:test";
import { describe, expect, it } from "vitest";
import { bearerHeaders, createBotSession, createOwnerSession } from "../helpers/auth";

const json = async <T>(response: Response): Promise<T> => response.json<T>();

describe("Stage 14 Admin Panel", () => {
  it("returns real dashboard metrics behind Owner + TOTP", async () => {
    const owner = await createOwnerSession(SELF);
    const response = await SELF.fetch("https://example.test/api/v1/admin/panel/dashboard", {
      headers: owner.headers,
    });
    expect(response.status).toBe(200);
    const body = await json<{
      data: {
        users: { total: number };
        health: { database: string };
        activity: unknown[];
      };
    }>(response);
    expect(body.data.users.total).toBeGreaterThanOrEqual(1);
    expect(body.data.health.database).toBe("available");
    expect(body.data.activity).toHaveLength(7);
  });

  it("masks Telegram identity until a justified short-lived grant exists", async () => {
    const owner = await createOwnerSession(SELF);
    const target = await createBotSession(SELF, "900000051");
    const masked = await SELF.fetch(
      `https://example.test/api/v1/admin/panel/users/${target.accountId}`,
      { headers: owner.headers },
    );
    expect(masked.status).toBe(200);
    expect(await masked.text()).toContain("••••0051");

    const grant = await SELF.fetch(
      "https://example.test/api/v1/admin/panel/users/sensitive-access",
      {
        method: "POST",
        headers: owner.headers,
        body: JSON.stringify({
          accountId: target.accountId,
          scope: "telegram_identity",
          reason: "Synthetic security investigation",
          durationMinutes: 5,
        }),
      },
    );
    expect(grant.status).toBe(201);
    const grantBody = await json<{ data: { id: string } }>(grant);
    const revealed = await SELF.fetch(
      `https://example.test/api/v1/admin/panel/users/${target.accountId}?sensitiveAccessGrant=${grantBody.data.id}`,
      { headers: owner.headers },
    );
    expect(revealed.status).toBe(200);
    expect(await revealed.text()).toContain('"telegramUserId":"900000051"');
  });

  it("keeps Owner immutable and admin audit append-only", async () => {
    const owner = await createOwnerSession(SELF);
    const response = await SELF.fetch(
      `https://example.test/api/v1/admin/panel/security/admins/${owner.accountId}/roles`,
      {
        method: "PUT",
        headers: owner.headers,
        body: JSON.stringify({ roles: ["admin"], reason: "Synthetic role policy test" }),
      },
    );
    expect(response.status).toBe(403);

    await env.DB.prepare(
      `INSERT INTO admin_actions
       (id, actor_account_id, action, target_type, request_id)
       VALUES (?1, ?2, 'synthetic_test', 'account', ?3)`,
    )
      .bind(crypto.randomUUID(), owner.accountId, crypto.randomUUID())
      .run();
    const audit = await env.DB.prepare(
      "SELECT id FROM admin_actions ORDER BY created_at DESC LIMIT 1",
    ).first<{ id: string }>();
    expect(audit).not.toBeNull();
    await expect(
      env.DB.prepare("DELETE FROM admin_actions WHERE id = ?1").bind(audit!.id).run(),
    ).rejects.toThrow(/append-only/u);
  });

  it("rejects non-admin sessions before any panel data is returned", async () => {
    const user = await createBotSession(SELF, "900000052");
    const response = await SELF.fetch("https://example.test/api/v1/admin/panel/users", {
      headers: bearerHeaders(user.accessToken),
    });
    expect(response.status).toBe(403);
  });
});
