import { researchInfrastructureState, researchLimits } from "@yuristim/research";
import {
  D1FeatureFlagRepository,
  D1FinancialRepository,
  D1ResearchRepository,
} from "@yuristim/database";
import { AppError } from "@yuristim/errors";
import { enforceFeatureFlag, sha256Hex } from "@yuristim/security";
import type { Context } from "hono";
import type { AppBindings } from "../types";

type ResearchContext = Context<AppBindings>;

const policyFor = (context: ResearchContext) => {
  const config = context.get("config");
  if (config === undefined) throw new AppError("SERVICE_UNAVAILABLE", "Configuration unavailable");
  return { timeoutMs: config.REQUEST_TIMEOUT_MS, signal: context.req.raw.signal };
};

export const researchRepositoryFor = (context: ResearchContext): D1ResearchRepository =>
  new D1ResearchRepository(context.env.DB, policyFor(context));

export const financialRepositoryForResearch = (context: ResearchContext): D1FinancialRepository =>
  new D1FinancialRepository(context.env.DB, policyFor(context));

export const principalAccountId = (context: ResearchContext): string => {
  const principal = context.get("principal");
  if (principal === undefined) throw new AppError("UNAUTHORIZED", "Authentication required");
  return principal.accountId;
};

export const assertActivePro = async (context: ResearchContext): Promise<void> => {
  const accountId = principalAccountId(context);
  if (!(await researchRepositoryFor(context).hasActivePro(accountId, new Date().toISOString()))) {
    throw new AppError("FORBIDDEN", "An active Pro subscription is required");
  }
};

export const enforceResearchFeature = async (
  context: ResearchContext,
  key:
    "research_workspace" | "research_source_discovery" | "research_exports" | "research_execution",
): Promise<void> => {
  const enabled = await new D1FeatureFlagRepository(context.env.DB, policyFor(context)).isEnabled(
    key,
  );
  enforceFeatureFlag(enabled);
};

export const researchCapabilities = async (context: ResearchContext) => {
  const accountId = principalAccountId(context);
  const repository = researchRepositoryFor(context);
  const sources = await repository.listSources();
  const model = await context.env.DB.prepare(
    "SELECT provider, model_id AS modelId, reasoning_effort AS reasoningEffort, status, pricing_key AS pricingKey FROM research_model_registry ORDER BY updated_at DESC LIMIT 1",
  ).first<Record<string, unknown>>();
  const executionFlag = await new D1FeatureFlagRepository(
    context.env.DB,
    policyFor(context),
  ).isEnabled("research_execution");
  const pricing = await context.env.DB.prepare(
    `SELECT 1 AS configured FROM pricing_versions v JOIN pricing_items i ON i.version_id = v.id
     WHERE v.status = 'active' AND i.price_key = 'research.openai.reasoning' LIMIT 1`,
  ).first<{ configured: number }>();
  return {
    modes: ["source_finder", "deep_research", "academic_research"],
    citationStyles: ["apa", "oscola", "chicago", "gost"],
    limits: researchLimits,
    activePro: await repository.hasActivePro(accountId, new Date().toISOString()),
    sources,
    model,
    execution: {
      available:
        executionFlag &&
        context.env.OPENAI_API_KEY !== undefined &&
        pricing?.configured === 1 &&
        context.env.RESEARCH_JOBS !== undefined &&
        model?.status === "active",
      featureEnabled: executionFlag,
      providerConfigured: context.env.OPENAI_API_KEY !== undefined,
      pricingConfigured: pricing?.configured === 1,
      durableExecutionConfigured: context.env.RESEARCH_JOBS !== undefined,
    },
    infrastructure: researchInfrastructureState,
  };
};

export const stableRequestHash = async (value: unknown): Promise<string> =>
  sha256Hex(JSON.stringify(value));

export const assertExecutionPrerequisites = async (context: ResearchContext): Promise<void> => {
  await enforceResearchFeature(context, "research_execution");
  if (context.env.OPENAI_API_KEY === undefined) {
    throw new AppError("SERVICE_UNAVAILABLE", "OpenAI provider is not configured");
  }
  if (context.env.RESEARCH_JOBS === undefined) {
    throw new AppError("SERVICE_UNAVAILABLE", "Durable research execution is not configured");
  }
  const model = await context.env.DB.prepare(
    "SELECT 1 AS active FROM research_model_registry WHERE status = 'active' LIMIT 1",
  ).first<{ active: number }>();
  if (model?.active !== 1) throw new AppError("SERVICE_UNAVAILABLE", "Research model is disabled");
};
