import { env } from "cloudflare:test";
import { D1InteractiveRepository } from "@yuristim/database";
import {
  calculateAlimony,
  calculateDeadline,
  calculateInheritance,
  calculateLabor,
  calculateMortgage,
  calculateVersionedMoneyRule,
  determineJurisdiction,
  type RuleSnapshot,
} from "@yuristim/interactive";
import { describe, expect, it } from "vitest";

const rule = (code: string, formula: Record<string, unknown> = {}): RuleSnapshot => ({
  code,
  version: 1,
  formula,
  effectiveFrom: "2026-01-01T00:00:00+05:00",
  effectiveTo: null,
  verifiedAt: "2026-11-29T00:00:00.000Z",
  legalBasis: [
    {
      title: "Synthetic verified fixture",
      provision: "test",
      officialUrl: "https://lex.uz/docs/test",
      effectiveFrom: "2026-01-01",
      verifiedAt: "2026-11-29",
    },
  ],
});

const mhekm = {
  code: "MHEKM",
  value: "1360000",
  unit: "UZS",
  effectiveFrom: "2026-09-01T00:00:00+05:00",
  effectiveTo: null,
  officialUrl: "https://lex.uz/docs/-8283656",
  verifiedAt: "2026-11-29T00:00:00.000Z",
};

const bhm = { ...mhekm, code: "BHM", value: "440000" };

describe("Interactive deterministic calculators", () => {
  const alimonyRule = rule("alimony.core", {
    shares: { "1": [1, 4], "2": [1, 3], "3+": [1, 2] },
    minimumPerChildMilli: 265,
    indexation: "mhekm_proportional",
  });
  const laborRule = rule("labor.compensation", {
    overtimeFirstTwoMilli: 1500,
    overtimeLaterMilli: 2000,
    nightMilli: 1500,
    holidayMilli: 2000,
    holidayWithDayOffMilli: 1000,
  });
  const deadlineRule = rule("deadline.fpc.general", {
    startsNextDay: true,
    rollNonWorkingEndForward: true,
    timezone: "Asia/Tashkent",
  });
  const inheritanceRule = rule("inheritance.core", {
    mandatoryShareMilli: 500,
    defaultSpouseCommonPropertyMilli: 500,
  });
  const jurisdictionRule = rule("jurisdiction.fpc.core", {
    civilIndividualDisputes: true,
    connectedCivilEconomic: "civil",
    connectedCivilAdministrative: "cannot_combine",
  });
  const mortgageRule = rule("mortgage.math", {
    annuity: true,
    differential: true,
    prepayment: true,
  });

  it("applies the verified alimony share and per-child minimum", () => {
    const result = calculateAlimony(
      { operation: "share", monthlyIncomeUzs: "1000000", children: 1 },
      alimonyRule,
      mhekm,
    );
    expect(result).toMatchObject({
      status: "calculated",
      amountUzs: "360400",
      creditCost: 0,
      aiUsed: false,
    });
  });

  it("calculates fixed-amount indexation and debt without negative periods", () => {
    const indexed = calculateAlimony(
      {
        operation: "indexation",
        originalAmountUzs: "500000",
        originalMinimumWageUzs: "1000000",
      },
      alimonyRule,
      mhekm,
    );
    expect(indexed.amountUzs).toBe("680000");
    const debt = calculateAlimony(
      {
        operation: "debt",
        periods: [
          { dueUzs: "400000", paidUzs: "100000" },
          { dueUzs: "400000", paidUzs: "500000" },
        ],
      },
      alimonyRule,
      mhekm,
    );
    expect(debt.amountUzs).toBe("300000");
  });

  it("calculates approved BHM/percent rules and rejects an unapproved repeat multiplier", () => {
    const result = calculateVersionedMoneyRule(
      "state_duty",
      { baseAmountUzs: "10000000" },
      rule("state.rule", { kind: "percent_min_max_bhm", rateMilli: 20, minimumBhmMilli: 500 }),
      bhm,
    );
    expect(result.amountUzs).toBe("220000");
    expect(() =>
      calculateVersionedMoneyRule(
        "fine",
        { repeat: true },
        rule("fine.rule", { kind: "fixed_bhm", rateMilli: 1000 }),
        bhm,
      ),
    ).toThrow(/not approved/);
  });

  it("uses verified labour overtime, night and holiday multipliers", () => {
    const overtime = calculateLabor(
      { operation: "overtime", hourlyRateUzs: "100000", hours: 3 },
      laborRule,
    );
    expect(overtime.amountUzs).toBe("500000");
    expect(
      calculateLabor({ operation: "night", hourlyRateUzs: "100000", hours: 2 }, laborRule)
        .amountUzs,
    ).toBe("300000");
    expect(
      calculateLabor({ operation: "holiday", hourlyRateUzs: "100000", hours: 2 }, laborRule)
        .amountUzs,
    ).toBe("400000");
  });

  it("calculates deadlines from the next day and rolls a weekend end forward", () => {
    const result = calculateDeadline(
      { startDate: "2026-11-27", amount: 1, unit: "days" },
      deadlineRule,
      ["2026-11-30"],
    );
    expect(result.values.endDate).toBe("2026-12-01");
    expect(result.values.timezone).toBe("Asia/Tashkent");
  });

  it("uses the official 2026 working Saturday and separate 5/6-day transfers", async () => {
    const repository = new D1InteractiveRepository(env.DB, {
      timeoutMs: 5000,
      signal: AbortSignal.timeout(5000),
    });
    const five = await repository.calendar("2026-01-01", 5);
    const six = await repository.calendar("2026-01-01", 6);
    const calc = (startDate: string, calendar: typeof five) =>
      calculateDeadline({ startDate, amount: 1, unit: "business_days" }, deadlineRule, calendar);
    expect(calc("2026-12-11", five).values).toMatchObject({
      endDate: "2026-12-12",
      calendarVerified: true,
      workweek: 5,
    });
    expect(calc("2026-03-19", five).values.endDate).toBe("2026-03-24");
    expect(calc("2026-03-19", six).values.endDate).toBe("2026-03-23");
    expect(calc("2026-05-26", six).values.endDate).toBe("2026-06-01");
    const nextYear = calc("2026-12-30", five);
    expect(nextYear.status).toBe("requires_professional_review");
    expect(nextYear.values.calendarVerified).toBe(false);
    expect(calc("2026-11-27", ["2026-11-30"]).status).toBe("requires_professional_review");
  });
  it("keeps spouse property outside the estate and computes mandatory minimum", () => {
    const result = calculateInheritance(
      {
        grossEstateUzs: "1000000000",
        debtsAndExpensesUzs: "100000000",
        heirs: 2,
        commonMaritalProperty: true,
      },
      inheritanceRule,
    );
    expect(result.values).toMatchObject({
      spousePropertyOutsideEstateUzs: "500000000",
      distributableEstateUzs: "400000000",
      equalLegalShareUzs: "200000000",
      mandatoryShareMinimumUzs: "100000000",
    });
  });

  it("returns only the verified connected-claim jurisdiction decision", () => {
    expect(
      determineJurisdiction({ claimTypes: ["civil", "economic"] }, jurisdictionRule).values,
    ).toMatchObject({ courtType: "civil", exactCourt: null });
    expect(
      determineJurisdiction({ claimTypes: ["civil", "administrative"] }, jurisdictionRule).status,
    ).toBe("blocked");
  });

  it("builds bounded annuity and differential mortgage schedules", () => {
    const annuity = calculateMortgage(
      {
        propertyPriceUzs: "100000000",
        downPaymentUzs: "20000000",
        months: 12,
        annualRateBps: 0,
        paymentType: "annuity",
        monthlyPrepaymentUzs: "0",
      },
      mortgageRule,
    );
    expect(annuity.values).toMatchObject({
      principalUzs: "80000000",
      totalInterestUzs: "0",
      actualMonths: 12,
    });
    expect(annuity.values.schedule as Array<unknown>).toHaveLength(12);
  });

  it("uses the approved rule version instead of hard-coded coefficients", () => {
    const result = calculateLabor(
      { operation: "night", hourlyRateUzs: "100000", hours: 2 },
      rule("labor.compensation", {
        overtimeFirstTwoMilli: 1100,
        overtimeLaterMilli: 1200,
        nightMilli: 1750,
        holidayMilli: 2250,
        holidayWithDayOffMilli: 1250,
      }),
    );
    expect(result.amountUzs).toBe("350000");
  });
});
