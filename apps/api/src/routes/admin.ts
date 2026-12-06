import { permissionsForRoles } from "@yuristim/admin";
import { successResponse } from "@yuristim/contracts";
import { AppError } from "@yuristim/errors";
import { decryptJson, encryptJson, generateTotpSecret, verifyTotpCode } from "@yuristim/security";
import { parseJsonBody, validateInput } from "@yuristim/validation";
import { Hono } from "hono";
import { z } from "zod";
import {
  adminRoleMiddleware,
  adminTotpMiddleware,
  csrfMiddleware,
  sessionAuthenticationMiddleware,
} from "../middleware/authentication";
import { enforceAuthRateLimit, repositoryFor, requireSecret } from "../services/auth";
import type { AppBindings } from "../types";

const totpCodeSchema = z.object({ code: z.string().regex(/^\d{6}$/u) });

export const adminRoutes = new Hono<AppBindings>();
adminRoutes.use("*", sessionAuthenticationMiddleware);
adminRoutes.use("*", csrfMiddleware);
adminRoutes.use("*", adminRoleMiddleware);

adminRoutes.post("/auth/totp/setup", async (context) => {
  const principal = context.get("principal");
  if (principal === undefined) throw new AppError("UNAUTHORIZED", "Authentication required");
  const repository = repositoryFor(context);
  const existingCredential = await repository.getTotpCredential(principal.accountId);
  if (existingCredential?.confirmedAt !== null && existingCredential !== null) {
    const verifiedAt = principal.adminVerifiedAt;
    const verifiedRecently =
      verifiedAt !== null &&
      verifiedAt !== undefined &&
      Date.now() - new Date(verifiedAt).getTime() <= 12 * 60 * 60 * 1_000;
    if (!verifiedRecently) {
      throw new AppError(
        "FORBIDDEN",
        "A verified admin session is required to rotate an existing TOTP credential",
      );
    }
  }
  const secret = generateTotpSecret();
  const now = new Date().toISOString();
  await repository.saveTotpCredential(
    principal.accountId,
    await encryptJson(
      { secret },
      requireSecret(context.env.AUTH_ENCRYPTION_KEY, "Authentication encryption key"),
    ),
    now,
  );
  await repository.recordSecurityEvent({
    accountId: principal.accountId,
    sessionId: principal.sessionId,
    eventType: existingCredential === null ? "admin_totp_setup_started" : "admin_totp_rotated",
    requestId: context.get("requestId"),
  });
  const label = encodeURIComponent(`Yuristim:${principal.accountId}`);
  const uri = `otpauth://totp/${label}?secret=${secret}&issuer=Yuristim&algorithm=SHA1&digits=6&period=30`;
  return context.json(
    successResponse({ secret, otpauthUri: uri, confirmed: false }, context.get("requestId")),
    201,
  );
});

const verifyCredential = async (
  context: Parameters<typeof repositoryFor>[0],
  requireConfirmed: boolean,
): Promise<number> => {
  const principal = context.get("principal");
  if (principal === undefined) throw new AppError("UNAUTHORIZED", "Authentication required");
  await enforceAuthRateLimit(context, "admin_totp", 5, 300, `account:${principal.accountId}`);
  const input = validateInput(totpCodeSchema, await parseJsonBody(context.req.raw));
  const credential = await repositoryFor(context).getTotpCredential(principal.accountId);
  if (credential === null || (requireConfirmed && credential.confirmedAt === null)) {
    throw new AppError("FORBIDDEN", "Admin TOTP is not configured");
  }
  const { secret } = await decryptJson<{ secret: string }>(
    credential.secretCiphertext,
    requireSecret(context.env.AUTH_ENCRYPTION_KEY, "Authentication encryption key"),
  );
  const step = await verifyTotpCode({
    secret,
    code: input.code,
    now: new Date(),
    lastUsedStep: credential.lastUsedStep,
  });
  if (step === null) throw new AppError("UNAUTHORIZED", "Invalid or replayed TOTP code");
  return step;
};

adminRoutes.post("/auth/totp/confirm", async (context) => {
  const principal = context.get("principal");
  if (principal === undefined) throw new AppError("UNAUTHORIZED", "Authentication required");
  const step = await verifyCredential(context, false);
  const now = new Date().toISOString();
  await repositoryFor(context).confirmTotp(principal.accountId, step, now);
  await repositoryFor(context).markAdminSessionVerified(principal.sessionId, now);
  return context.json(
    successResponse({ confirmed: true, verifiedAt: now }, context.get("requestId")),
  );
});

adminRoutes.post("/auth/totp/verify", async (context) => {
  const principal = context.get("principal");
  if (principal === undefined) throw new AppError("UNAUTHORIZED", "Authentication required");
  const step = await verifyCredential(context, true);
  const now = new Date().toISOString();
  await repositoryFor(context).confirmTotp(principal.accountId, step, now);
  await repositoryFor(context).markAdminSessionVerified(principal.sessionId, now);
  await repositoryFor(context).recordSecurityEvent({
    accountId: principal.accountId,
    sessionId: principal.sessionId,
    eventType: "admin_totp_verified",
    requestId: context.get("requestId"),
  });
  return context.json(
    successResponse({ verified: true, verifiedAt: now }, context.get("requestId")),
  );
});

adminRoutes.get("/auth/context", adminTotpMiddleware, (context) => {
  const principal = context.get("principal");
  if (principal === undefined) throw new AppError("UNAUTHORIZED", "Authentication required");
  return context.json(
    successResponse(
      {
        accountId: principal.accountId,
        roles: principal.roles,
        permissions: permissionsForRoles(principal.roles),
        totpVerifiedAt: principal.adminVerifiedAt,
      },
      context.get("requestId"),
    ),
  );
});
