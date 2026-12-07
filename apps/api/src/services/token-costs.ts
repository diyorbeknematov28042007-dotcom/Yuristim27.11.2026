import type { D1FinancialRepository } from "@yuristim/database";
import { type CostEstimate } from "@yuristim/database";
import { AppError } from "@yuristim/errors";
const components = ["input", "cached_input", "output"] as const;
type Component = (typeof components)[number];
export type TokenRates = Record<Component, number>;
export const tokenDirectCost = (
  rates: TokenRates,
  input: number,
  output: number,
  cached = 0,
): number => {
  for (const v of [input, output, cached, ...Object.values(rates)])
    if (!Number.isSafeInteger(v) || v < 0)
      throw new AppError("SERVICE_UNAVAILABLE", "Provider usage or price is invalid");
  if (cached > input) throw new AppError("SERVICE_UNAVAILABLE", "Cached input exceeds total input");
  const numerator =
    BigInt(input - cached) * BigInt(rates.input) +
    BigInt(cached) * BigInt(rates.cached_input) +
    BigInt(output) * BigInt(rates.output);
  const cost = (numerator + 999999n) / 1000000n;
  if (cost > BigInt(Number.MAX_SAFE_INTEGER))
    throw new AppError("VALIDATION_ERROR", "Token cost exceeds safe integer range");
  return Number(cost);
};
export const quoteTokens = async (
  financial: D1FinancialRepository,
  key: string,
  input: number,
  output: number,
): Promise<{ estimate: CostEstimate; rates: TokenRates }> => {
  const prices = await Promise.all(components.map((c) => financial.estimateCost(`${key}.${c}`, 1)));
  if (
    prices.some(
      (p) =>
        p.unitName !== "million_tokens" ||
        p.priceVersionId !== prices[0]!.priceVersionId ||
        p.provider !== prices[0]!.provider ||
        p.serviceKey !== prices[0]!.serviceKey,
    )
  )
    throw new AppError(
      "SERVICE_UNAVAILABLE",
      "Token pricing components must use the same verified version and million-token unit",
    );
  const rates: TokenRates = {
    input: prices[0]!.directCostMicroUzs,
    cached_input: prices[1]!.directCostMicroUzs,
    output: prices[2]!.directCostMicroUzs,
  };
  if (rates.cached_input > rates.input)
    throw new AppError(
      "SERVICE_UNAVAILABLE",
      "Cached price exceeds the uncached reservation bound",
    );
  const direct = tokenDirectCost(rates, input, output);
  if (!Number.isSafeInteger(direct * 4))
    throw new AppError("VALIDATION_ERROR", "Credit charge exceeds safe integer range");
  return {
    rates,
    estimate: {
      ...prices[0]!,
      priceKey: key,
      units: 1,
      directCostMicroUzs: direct,
      chargeMicrocredits: direct * 4,
    },
  };
};
export const snapshotTokenRates = async (
  db: D1Database,
  id: string,
  quote: { estimate: CostEstimate; rates: TokenRates },
): Promise<void> => {
  await db.batch(
    components.map((c) =>
      db
        .prepare(
          "INSERT OR IGNORE INTO token_reservation_rates(reservation_id,component,price_version_id,micro_uzs_per_million) VALUES(?1,?2,?3,?4)",
        )
        .bind(id, c, quote.estimate.priceVersionId, quote.rates[c]),
    ),
  );
};
export const actualTokenCost = async (
  db: D1Database,
  reservation: string,
  input: number,
  output: number,
  cached = 0,
): Promise<number> => {
  const rows = await db
    .prepare(
      "SELECT component,micro_uzs_per_million FROM token_reservation_rates WHERE reservation_id=?1",
    )
    .bind(reservation)
    .all<{ component: Component; micro_uzs_per_million: number }>();
  if (rows.results.length !== 3)
    throw new AppError("SERVICE_UNAVAILABLE", "Token rate snapshot unavailable");
  const rates = {} as TokenRates;
  for (const r of rows.results) rates[r.component] = r.micro_uzs_per_million;
  return tokenDirectCost(rates, input, output, cached);
};
