import { D1FeatureFlagRepository, D1InteractiveRepository } from "@yuristim/database";
import { AppError } from "@yuristim/errors";
import { enforceFeatureFlag } from "@yuristim/security";
import type { Context } from "hono";
import type { AppBindings } from "../types";

type InteractiveContext = Context<AppBindings>;

export const interactiveRepositoryFor = (context: InteractiveContext): D1InteractiveRepository => {
  const config = context.get("config");
  if (config === undefined) throw new AppError("SERVICE_UNAVAILABLE", "Configuration unavailable");
  return new D1InteractiveRepository(context.env.DB, {
    timeoutMs: config.REQUEST_TIMEOUT_MS,
    signal: context.req.raw.signal,
  });
};

export const enforceInteractiveServices = async (context: InteractiveContext): Promise<void> => {
  const config = context.get("config");
  if (config === undefined) throw new AppError("SERVICE_UNAVAILABLE", "Configuration unavailable");
  const flags = new D1FeatureFlagRepository(context.env.DB, {
    timeoutMs: config.REQUEST_TIMEOUT_MS,
    signal: context.req.raw.signal,
  });
  enforceFeatureFlag(await flags.isEnabled("interactive_services"));
};
