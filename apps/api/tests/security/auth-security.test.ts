import { env, SELF } from "cloudflare:test";
import {
  generateTotpCode,
  toBase64Url,
  utf8,
  verifyTelegramOidcIdToken,
  verifyTelegramMiniAppInitData,
  verifyTotpCode,
} from "@yuristim/security";
import { describe, expect, it } from "vitest";
import { createHmac } from "node:crypto";
import { createBotSession, signedMiniAppData } from "../helpers/auth";

describe("authentication security controls", () => {
  it("verifies bot-token HMAC including the independent Ed25519 signature field", async () => {
    const botToken = "synthetic-token-independent-hmac-vector";
    const now = new Date("2026-12-07T10:00:00Z");
    const fields = new URLSearchParams({
      auth_date: String(now.getTime() / 1000),
      query_id: "independent-vector",
      signature: "synthetic-ed25519-proof_ABC-123",
      user: JSON.stringify({ id: 820000009, first_name: "Synthetic" }),
    });
    // Independent Node implementation: do not use the application's signer/canonicalizer.
    const secret = createHmac("sha256", "WebAppData").update(botToken).digest();
    const check = [...fields.entries()]
      .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
      .map(([key, value]) => `${key}=${value}`)
      .join("\n");
    fields.set("hash", createHmac("sha256", secret).update(check).digest("hex"));
    const verify = () =>
      verifyTelegramMiniAppInitData({
        initData: fields.toString(),
        botToken,
        now,
        maximumAgeSeconds: 300,
      });
    await expect(verify()).resolves.toMatchObject({ telegramUserId: "820000009" });
    fields.set("signature", "changed-third-party-proof");
    await expect(verify()).rejects.toThrow("Invalid Telegram signature");
  });

  it("enforces double-submit CSRF for cookie-authenticated mutations", async () => {
    const initData = await signedMiniAppData(820000001);
    const login = await SELF.fetch("https://example.test/api/v1/auth/telegram/mini-app", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ initData }),
    });
    expect(login.status).toBe(200);
    const setCookie = login.headers.get("set-cookie") ?? "";
    const session = setCookie.match(/__Host-yuristim_session=([^;,]+)/u)?.[1];
    const csrf = setCookie.match(/__Host-yuristim_csrf=([^;,]+)/u)?.[1];
    expect(session).toBeTypeOf("string");
    expect(csrf).toBeTypeOf("string");
    const cookie = `__Host-yuristim_session=${session}; __Host-yuristim_csrf=${csrf}`;

    const missing = await SELF.fetch("https://example.test/api/v1/account/profile", {
      method: "PATCH",
      headers: { cookie, "content-type": "application/json" },
      body: JSON.stringify({ locale: "en" }),
    });
    expect(missing.status).toBe(403);

    const valid = await SELF.fetch("https://example.test/api/v1/account/profile", {
      method: "PATCH",
      headers: { cookie, "content-type": "application/json", "x-csrf-token": csrf ?? "" },
      body: JSON.stringify({ locale: "en" }),
    });
    expect(valid.status).toBe(200);
  });

  it("default-denies non-admin users from admin authentication", async () => {
    const { accessToken } = await createBotSession(SELF, "820000002");
    const response = await SELF.fetch("https://example.test/api/v1/admin/auth/totp/setup", {
      method: "POST",
      headers: { authorization: `Bearer ${accessToken}` },
    });
    expect(response.status).toBe(403);
    expect(await response.json()).toMatchObject({
      success: false,
      error: { code: "FORBIDDEN" },
    });
  });

  it("accepts a TOTP only once per time step", async () => {
    const secret = "JBSWY3DPEHPK3PXP";
    const step = Math.floor(Date.now() / 30_000);
    const code = await generateTotpCode(secret, step);
    await expect(verifyTotpCode({ secret, code, now: new Date(step * 30_000) })).resolves.toBe(
      step,
    );
    await expect(
      verifyTotpCode({ secret, code, now: new Date(step * 30_000), lastUsedStep: step }),
    ).resolves.toBeNull();
  });

  it("requires an owner role and TOTP before exposing admin context", async () => {
    const { accessToken } = await createBotSession(SELF, "900000001");
    const headers = { authorization: `Bearer ${accessToken}`, "content-type": "application/json" };
    const beforeTotp = await SELF.fetch("https://example.test/api/v1/admin/auth/context", {
      headers,
    });
    expect(beforeTotp.status).toBe(403);

    const setup = await SELF.fetch("https://example.test/api/v1/admin/auth/totp/setup", {
      method: "POST",
      headers,
    });
    expect(setup.status).toBe(201);
    const setupBody = await setup.json<{ data: { secret: string } }>();
    const step = Math.floor(Date.now() / 30_000);
    const code = await generateTotpCode(setupBody.data.secret, step);
    const confirm = await SELF.fetch("https://example.test/api/v1/admin/auth/totp/confirm", {
      method: "POST",
      headers,
      body: JSON.stringify({ code }),
    });
    expect(confirm.status).toBe(200);

    const context = await SELF.fetch("https://example.test/api/v1/admin/auth/context", { headers });
    expect(context.status).toBe(200);
    const contextBody = await context.json<{
      success: boolean;
      data: { roles: string[]; permissions: string[] };
    }>();
    expect(contextBody.success).toBe(true);
    expect(contextBody.data.roles).toContain("owner");
    expect(contextBody.data.permissions).toEqual(
      expect.arrayContaining([
        "dashboard:read",
        "users:sensitive_access",
        "pricing:manage",
        "security:manage_roles",
        "settings:manage",
      ]),
    );
    expect(contextBody.data.permissions).not.toContain("admin:*");

    const unverifiedRotationSession = await createBotSession(SELF, "900000001");
    const blockedRotation = await SELF.fetch("https://example.test/api/v1/admin/auth/totp/setup", {
      method: "POST",
      headers: {
        authorization: `Bearer ${unverifiedRotationSession.accessToken}`,
        "content-type": "application/json",
      },
    });
    expect(blockedRotation.status).toBe(403);
  });

  it("records one transactional Owner bootstrap audit event across concurrent verified logins", async () => {
    const sessions = await Promise.all([
      createBotSession(SELF, "900000001"),
      createBotSession(SELF, "900000001"),
    ]);
    expect(sessions[0].accountId).toBe(sessions[1].accountId);
    const rows = await env.DB.prepare(
      "SELECT metadata_json,request_id FROM audit_events WHERE action='auth.role_bootstrap' AND entity_id=?1",
    )
      .bind(sessions[0].accountId)
      .all<{ metadata_json: string; request_id: string }>();
    expect(rows.results).toHaveLength(1);
    expect(JSON.parse(rows.results[0]!.metadata_json)).toMatchObject({
      role: "owner",
      source: "verified_telegram_owner_allowlist",
    });
    expect(rows.results[0]!.request_id.length).toBeGreaterThan(0);
  });

  it("verifies Telegram OIDC RS256 signature, audience, issuer and nonce", async () => {
    const keyPair = await crypto.subtle.generateKey(
      {
        name: "RSASSA-PKCS1-v1_5",
        modulusLength: 2048,
        publicExponent: new Uint8Array([1, 0, 1]),
        hash: "SHA-256",
      },
      true,
      ["sign", "verify"],
    );
    const publicJwk = await crypto.subtle.exportKey("jwk", keyPair.publicKey);
    const now = Math.floor(Date.now() / 1_000);
    const header = toBase64Url(utf8(JSON.stringify({ alg: "RS256", kid: "telegram-test" })));
    const payload = toBase64Url(
      utf8(
        JSON.stringify({
          iss: "https://oauth.telegram.org",
          aud: "synthetic-oidc-client",
          sub: "different-oidc-subject",
          id: 820000003,
          iat: now,
          exp: now + 300,
          nonce: "synthetic-nonce",
          name: "OIDC User",
        }),
      ),
    );
    const signingInput = `${header}.${payload}`;
    const signature = await crypto.subtle.sign(
      "RSASSA-PKCS1-v1_5",
      keyPair.privateKey,
      Uint8Array.from(utf8(signingInput)).buffer,
    );
    const token = `${signingInput}.${toBase64Url(signature)}`;
    const missingId = JSON.parse(
      new TextDecoder().decode(
        Uint8Array.from(atob(payload.replace(/-/g, "+").replace(/_/g, "/")), (c) =>
          c.charCodeAt(0),
        ),
      ),
    ) as Record<string, unknown>;
    delete missingId.id;
    missingId.sub = "820000003";
    const missingInput = `${header}.${toBase64Url(utf8(JSON.stringify(missingId)))}`;
    const missingSignature = await crypto.subtle.sign(
      "RSASSA-PKCS1-v1_5",
      keyPair.privateKey,
      Uint8Array.from(utf8(missingInput)).buffer,
    );
    await expect(
      verifyTelegramOidcIdToken({
        idToken: `${missingInput}.${toBase64Url(missingSignature)}`,
        jwks: { keys: [{ ...publicJwk, kid: "telegram-test" }] },
        clientId: "synthetic-oidc-client",
        nonce: "synthetic-nonce",
        now: new Date(now * 1000),
      }),
    ).rejects.toThrow(/identity/);
    await expect(
      verifyTelegramOidcIdToken({
        idToken: token,
        jwks: { keys: [{ ...publicJwk, kid: "telegram-test" }] },
        clientId: "synthetic-oidc-client",
        nonce: "synthetic-nonce",
        now: new Date(now * 1_000),
      }),
    ).resolves.toMatchObject({ telegramUserId: "820000003", displayName: "OIDC User" });
    await expect(
      verifyTelegramOidcIdToken({
        idToken: token,
        jwks: { keys: [{ ...publicJwk, kid: "telegram-test" }] },
        clientId: "synthetic-oidc-client",
        nonce: "wrong-nonce",
        now: new Date(now * 1_000),
      }),
    ).rejects.toThrow(/claims/);
  });
});
