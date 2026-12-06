import { describe, expect, it } from "vitest";
import { tokenDirectCost } from "../../src/services/token-costs";
describe("provider component metering", () => {
  const rates = { input: 8_000_000, cached_input: 400_000, output: 40_000_000 };
  it("bills cached input as a subset and output separately", () => {
    expect(tokenDirectCost(rates, 1000, 100, 200)).toBe(10480);
    expect(tokenDirectCost(rates, 1000, 100, 0)).toBe(12000);
  });
  it("rounds the summed rational cost once, preserving zero usage", () => {
    expect(tokenDirectCost({ input: 1, cached_input: 1, output: 1 }, 1, 1)).toBe(1);
    expect(tokenDirectCost(rates, 0, 0)).toBe(0);
  });
  it("rejects malformed usage, cached overcount and unsafe integer costs", () => {
    for (const [input, output, cached] of [
      [1, 0, 2],
      [-1, 1, 0],
      [1.5, 2, 0],
      [1, Infinity, 0],
    ])
      expect(() => tokenDirectCost(rates, input!, output!, cached)).toThrow();
    expect(() =>
      tokenDirectCost(
        { input: Number.MAX_SAFE_INTEGER, cached_input: 0, output: 1 },
        Number.MAX_SAFE_INTEGER,
        0,
      ),
    ).toThrow(/safe integer/);
  });
});
