export const interactiveServiceCodes = [
  "alimony",
  "state_duty",
  "labor",
  "deadline",
  "inheritance",
  "fine",
  "jurisdiction",
  "mortgage",
] as const;

export type InteractiveServiceCode = (typeof interactiveServiceCodes)[number];
export type Locale = "uz" | "ru" | "en";

export type LegalBasis = {
  title: string;
  provision: string | null;
  officialUrl: string | null;
  effectiveFrom: string;
  verifiedAt: string;
};

export type RuleSnapshot = {
  code: string;
  version: number;
  formula: Record<string, unknown>;
  effectiveFrom: string;
  effectiveTo: string | null;
  verifiedAt: string;
  legalBasis: LegalBasis[];
};

export type ParameterSnapshot = {
  code: string;
  title?: string;
  value: string;
  unit: string;
  effectiveFrom: string;
  effectiveTo: string | null;
  officialUrl: string;
  verifiedAt: string;
};

export type CalculationOutput = {
  service: InteractiveServiceCode;
  operation: string;
  locale: Locale;
  status: "calculated" | "blocked" | "requires_professional_review";
  amountUzs?: string;
  values: Record<string, string | number | boolean | null | Array<Record<string, string>>>;
  formula: string;
  appliedParameters: Array<{
    code: string;
    value: string;
    unit: string;
    effectiveFrom: string;
  }>;
  legalBasis: LegalBasis[];
  effectiveAt: string;
  limitations: string[];
  creditCost: 0;
  aiUsed: false;
};

const MAX_MONEY = 9_000_000_000_000_000n;

const localeOf = (value: unknown): Locale => {
  if (value === undefined) return "uz";
  if (value === "uz" || value === "ru" || value === "en") return value;
  throw new Error("locale must be uz, ru or en");
};

const money = (value: unknown, field: string): bigint => {
  if (typeof value !== "string" || !/^\d+$/.test(value)) {
    throw new Error(`${field} must be a non-negative integer UZS string`);
  }
  const parsed = BigInt(value);
  if (parsed > MAX_MONEY) throw new Error(`${field} exceeds the supported range`);
  return parsed;
};

const positiveInteger = (value: unknown, field: string, maximum = 10_000): number => {
  if (typeof value !== "number" || !Number.isInteger(value) || value < 1 || value > maximum) {
    throw new Error(`${field} must be a positive integer`);
  }
  return value;
};

const nonNegativeNumber = (value: unknown, field: string, maximum = 1_000_000): number => {
  if (typeof value !== "number" || !Number.isFinite(value) || value < 0 || value > maximum) {
    throw new Error(`${field} must be a non-negative number`);
  }
  return value;
};

const ceilRatio = (value: bigint, numerator: bigint, denominator: bigint): bigint =>
  (value * numerator + denominator - 1n) / denominator;

const roundedRatio = (value: bigint, numerator: bigint, denominator: bigint): bigint =>
  (value * numerator + denominator / 2n) / denominator;

const ruleNumber = (
  formula: Record<string, unknown>,
  key: string,
  minimum: number,
  maximum: number,
): number => {
  const value = formula[key];
  if (typeof value !== "number" || !Number.isInteger(value) || value < minimum || value > maximum) {
    throw new Error(`Approved rule field ${key} is invalid`);
  }
  return value;
};

const ruleBoolean = (formula: Record<string, unknown>, key: string): boolean => {
  const value = formula[key];
  if (typeof value !== "boolean") throw new Error(`Approved rule field ${key} is invalid`);
  return value;
};

const baseResult = (
  service: InteractiveServiceCode,
  operation: string,
  locale: Locale,
  rule: RuleSnapshot,
  parameters: ParameterSnapshot[],
  limitations: string[],
): Omit<CalculationOutput, "status" | "values" | "formula"> => ({
  service,
  operation,
  locale,
  appliedParameters: parameters.map((item) => ({
    code: item.code,
    value: item.value,
    unit: item.unit,
    effectiveFrom: item.effectiveFrom,
  })),
  legalBasis: rule.legalBasis,
  effectiveAt: rule.effectiveFrom,
  limitations,
  creditCost: 0,
  aiUsed: false,
});

export const blockedCalculation = (
  service: InteractiveServiceCode,
  operation: string,
  blocker: string,
  effectiveAt: string,
  locale: Locale = "uz",
): CalculationOutput => ({
  service,
  operation,
  locale,
  status: "blocked",
  values: { blocker },
  formula: "blocked: verified rule version is required",
  appliedParameters: [],
  legalBasis: [],
  effectiveAt,
  limitations: ["Tasdiqlanmagan norma yoki stavka bo‘yicha hisob-kitob qilinmadi."],
  creditCost: 0,
  aiUsed: false,
});

export const calculateAlimony = (
  input: Record<string, unknown>,
  rule: RuleSnapshot,
  minimumWage: ParameterSnapshot,
): CalculationOutput => {
  const operation = typeof input.operation === "string" ? input.operation : "share";
  const locale = localeOf(input.locale);
  const common = baseResult(
    "alimony",
    operation,
    locale,
    rule,
    [minimumWage],
    [
      "Sud taraflarning moddiy va oilaviy ahvoliga qarab ulushni kamaytirishi yoki ko‘paytirishi mumkin.",
      "Natija sud hujjati yoki notarial kelishuv o‘rnini bosmaydi.",
    ],
  );

  if (operation === "share") {
    const income = money(input.monthlyIncomeUzs, "monthlyIncomeUzs");
    const children = positiveInteger(input.children, "children", 20);
    const shares = rule.formula.shares;
    if (typeof shares !== "object" || shares === null || Array.isArray(shares)) {
      throw new Error("Approved alimony share table is invalid");
    }
    const rawShare = (shares as Record<string, unknown>)[
      children === 1 ? "1" : children === 2 ? "2" : "3+"
    ];
    if (
      !Array.isArray(rawShare) ||
      rawShare.length !== 2 ||
      rawShare.some((value) => typeof value !== "number" || !Number.isInteger(value) || value < 1)
    ) {
      throw new Error("Approved alimony share is invalid");
    }
    const share: readonly [bigint, bigint] = [
      BigInt(rawShare[0] as number),
      BigInt(rawShare[1] as number),
    ];
    const statutoryShare = roundedRatio(income, share[0], share[1]);
    const minimumPerChildMilli = ruleNumber(rule.formula, "minimumPerChildMilli", 1, 1000);
    const minimumPerChild = ceilRatio(
      money(minimumWage.value, "MHEKM"),
      BigInt(minimumPerChildMilli),
      1000n,
    );
    const statutoryMinimum = minimumPerChild * BigInt(children);
    const result = statutoryShare > statutoryMinimum ? statutoryShare : statutoryMinimum;
    return {
      ...common,
      status: "calculated",
      amountUzs: result.toString(),
      values: {
        children,
        statutoryShareUzs: statutoryShare.toString(),
        minimumPerChildUzs: minimumPerChild.toString(),
        statutoryMinimumUzs: statutoryMinimum.toString(),
      },
      formula: `max(income × ${share[0]}/${share[1]}, children × MHEKM × ${minimumPerChildMilli / 10}%)`,
    };
  }

  if (operation === "fixed") {
    const fixed = money(input.fixedAmountUzs, "fixedAmountUzs");
    return {
      ...common,
      status: "requires_professional_review",
      amountUzs: fixed.toString(),
      values: { fixedAmountUzs: fixed.toString() },
      formula: "fixed amount supplied by a court decision or valid agreement",
      limitations: [...common.limitations, "Qat’iy summani kalkulyator mustaqil belgilamaydi."],
    };
  }

  if (operation === "indexation") {
    if (rule.formula.indexation !== "mhekm_proportional") {
      throw new Error("Approved alimony indexation rule is invalid");
    }
    const original = money(input.originalAmountUzs, "originalAmountUzs");
    const oldMinimum = money(input.originalMinimumWageUzs, "originalMinimumWageUzs");
    const currentMinimum = money(minimumWage.value, "MHEKM");
    if (oldMinimum === 0n) throw new Error("originalMinimumWageUzs must be greater than zero");
    const indexed = roundedRatio(original, currentMinimum, oldMinimum);
    return {
      ...common,
      status: "calculated",
      amountUzs: indexed.toString(),
      values: {
        originalAmountUzs: original.toString(),
        originalMinimumWageUzs: oldMinimum.toString(),
        currentMinimumWageUzs: currentMinimum.toString(),
      },
      formula: "original fixed amount × current MHEKM ÷ original MHEKM",
    };
  }

  if (operation === "debt") {
    if (!Array.isArray(input.periods) || input.periods.length < 1 || input.periods.length > 1200) {
      throw new Error("periods must contain 1 to 1200 entries");
    }
    const rows = input.periods.map((raw, index) => {
      if (typeof raw !== "object" || raw === null) throw new Error(`periods.${index} is invalid`);
      const record = raw as Record<string, unknown>;
      const due = money(record.dueUzs, `periods.${index}.dueUzs`);
      const paid = money(record.paidUzs, `periods.${index}.paidUzs`);
      return { due, paid, debt: due > paid ? due - paid : 0n };
    });
    const total = rows.reduce((sum, row) => sum + row.debt, 0n);
    return {
      ...common,
      status: "requires_professional_review",
      amountUzs: total.toString(),
      values: { periods: rows.length, totalDebtUzs: total.toString() },
      formula: "Σ max(period due − period paid, 0)",
      limitations: [
        ...common.limitations,
        "Penya, ijro xarajatlari, kechirish yoki sud tomonidan o‘zgartirish alohida tekshiriladi.",
      ],
    };
  }

  const amount = money(input.monthlyAmountUzs, "monthlyAmountUzs");
  const months = positiveInteger(input.months, "months", 1200);
  const schedule = Array.from({ length: months }, (_, index) => ({
    period: String(index + 1),
    amountUzs: amount.toString(),
  }));
  return {
    ...common,
    status: "calculated",
    amountUzs: (amount * BigInt(months)).toString(),
    values: { schedule },
    formula: "monthly amount × number of months",
  };
};

type MonetaryRule = {
  kind: "fixed_bhm" | "fixed_uzs" | "percent" | "percent_min_max_bhm";
  rateMilli?: number;
  fixedUzs?: string;
  minimumBhmMilli?: number;
  maximumBhmMilli?: number;
  repeatMultiplierMilli?: number;
};

export const calculateVersionedMoneyRule = (
  service: "state_duty" | "fine",
  input: Record<string, unknown>,
  rule: RuleSnapshot,
  bhm: ParameterSnapshot,
): CalculationOutput => {
  const formula = rule.formula as MonetaryRule;
  const base = baseResult(
    service,
    typeof input.operation === "string" ? input.operation : "calculate",
    localeOf(input.locale),
    rule,
    [bhm],
    [
      "Imtiyoz, kechiktirish, bo‘lib to‘lash, qaytarish yoki takroriylik faqat tasdiqlangan rule-versionda qo‘llanadi.",
    ],
  );
  const bhmValue = money(bhm.value, "BHM");
  const rateMilli = BigInt(formula.rateMilli ?? 0);
  let result: bigint;
  let expression: string;
  if (formula.kind === "fixed_bhm") {
    result = roundedRatio(bhmValue, rateMilli, 1000n);
    expression = "BHM × approved rate";
  } else if (formula.kind === "fixed_uzs") {
    result = money(formula.fixedUzs, "rule.fixedUzs");
    expression = "approved fixed UZS amount";
  } else {
    const claim = money(input.baseAmountUzs, "baseAmountUzs");
    result = roundedRatio(claim, rateMilli, 1000n);
    expression = "base amount × approved rate";
    if (formula.kind === "percent_min_max_bhm") {
      const minimum = roundedRatio(bhmValue, BigInt(formula.minimumBhmMilli ?? 0), 1000n);
      const maximum = roundedRatio(bhmValue, BigInt(formula.maximumBhmMilli ?? 0), 1000n);
      if (result < minimum) result = minimum;
      if (maximum > 0n && result > maximum) result = maximum;
      expression = "clamp(base amount × approved rate, BHM minimum, BHM maximum)";
    }
  }
  if (input.repeat === true) {
    const multiplier = BigInt(formula.repeatMultiplierMilli ?? 0);
    if (multiplier < 1000n) throw new Error("Repeated-offence multiplier is not approved");
    result = roundedRatio(result, multiplier, 1000n);
    expression += " × approved repeat multiplier";
  }
  return {
    ...base,
    status: "calculated",
    amountUzs: result.toString(),
    values: { ruleCode: rule.code, ruleVersion: rule.version },
    formula: expression,
  };
};

export const calculateLabor = (
  input: Record<string, unknown>,
  rule: RuleSnapshot,
): CalculationOutput => {
  const operation = String(input.operation);
  const overtimeFirstTwo = ruleNumber(rule.formula, "overtimeFirstTwoMilli", 1000, 10000) / 1000;
  const overtimeLater = ruleNumber(rule.formula, "overtimeLaterMilli", 1000, 10000) / 1000;
  const night = ruleNumber(rule.formula, "nightMilli", 1000, 10000) / 1000;
  const holiday = ruleNumber(rule.formula, "holidayMilli", 1000, 10000) / 1000;
  const holidayWithDayOff = ruleNumber(rule.formula, "holidayWithDayOffMilli", 1000, 10000) / 1000;
  const hourly = money(input.hourlyRateUzs, "hourlyRateUzs");
  const hours = nonNegativeNumber(input.hours, "hours", 10_000);
  const thousandths = (value: number): bigint => BigInt(Math.round(value * 1000));
  const pay = (multiplier: number, selectedHours = hours): bigint =>
    roundedRatio(
      hourly * BigInt(Math.round(selectedHours * 1000)),
      thousandths(multiplier),
      1_000_000n,
    );
  const base = baseResult(
    "labor",
    operation,
    localeOf(input.locale),
    rule,
    [],
    [
      "Jamoa shartnomasi yoki mehnat shartnomasi yuqoriroq miqdorni belgilashi mumkin.",
      "Soliq va boshqa ushlanmalar hisoblanmagan.",
    ],
  );
  let amount: bigint;
  let formula: string;
  if (operation === "overtime") {
    const first = Math.min(hours, 2);
    const remaining = Math.max(0, hours - 2);
    amount = pay(overtimeFirstTwo, first) + pay(overtimeLater, remaining);
    formula = `first 2 hours × hourly rate × ${overtimeFirstTwo} + remaining hours × hourly rate × ${overtimeLater}`;
  } else if (operation === "night") {
    amount = pay(night);
    formula = `night hours × hourly rate × ${night}`;
  } else if (operation === "holiday") {
    const dayOffProvided = input.dayOffProvided === true;
    amount = pay(dayOffProvided ? holidayWithDayOff : holiday);
    formula = dayOffProvided
      ? `holiday hours × hourly rate × ${holidayWithDayOff} (another rest day supplied)`
      : `holiday hours × hourly rate × ${holiday}`;
  } else if (operation === "salary") {
    amount = pay(1);
    formula = "worked hours × hourly rate";
  } else if (operation === "leave" || operation === "unused_leave") {
    const daily = money(input.averageDailyEarningsUzs, "averageDailyEarningsUzs");
    const days = positiveInteger(input.days, "days", 366);
    amount = daily * BigInt(days);
    formula = "verified average daily earnings supplied by payroll × payable days";
  } else if (operation === "termination") {
    const wage = money(input.wageDueUzs, "wageDueUzs");
    const leave = money(input.leaveCompensationUzs, "leaveCompensationUzs");
    const severance = money(input.severanceUzs, "severanceUzs");
    amount = wage + leave + severance;
    formula = "wage due + verified leave compensation + verified severance amount";
  } else {
    throw new Error("Delayed-payment legal compensation rule is not approved");
  }
  return {
    ...base,
    status:
      operation === "leave" || operation === "unused_leave" || operation === "termination"
        ? "requires_professional_review"
        : "calculated",
    amountUzs: amount.toString(),
    values: { hours, hourlyRateUzs: hourly.toString() },
    formula,
  };
};

const DATE_ONLY = /^\d{4}-\d{2}-\d{2}$/;
const parseDate = (value: unknown): Date => {
  if (typeof value !== "string" || !DATE_ONLY.test(value)) throw new Error("Invalid date");
  const date = new Date(`${value}T00:00:00.000Z`);
  if (!Number.isFinite(date.getTime()) || date.toISOString().slice(0, 10) !== value) {
    throw new Error("Invalid calendar date");
  }
  return date;
};
const dateOnly = (date: Date): string => date.toISOString().slice(0, 10);
const addDays = (date: Date, days: number): Date =>
  new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate() + days));
export type CalendarSnapshot = {
  id: string;
  workweek: 5 | 6;
  validFrom: string;
  validTo: string;
  sources: string[];
  overrides: Record<string, boolean>;
};
export const calculateDeadline = (
  input: Record<string, unknown>,
  rule: RuleSnapshot,
  holidays: string[] | CalendarSnapshot,
): CalculationOutput => {
  if (
    !ruleBoolean(rule.formula, "startsNextDay") ||
    !ruleBoolean(rule.formula, "rollNonWorkingEndForward") ||
    rule.formula.timezone !== "Asia/Tashkent"
  ) {
    throw new Error("Approved deadline rule is unsupported");
  }
  const start = parseDate(input.startDate);
  const amount = positiveInteger(input.amount, "amount", 10_000);
  const unit = String(input.unit);
  const calendar = Array.isArray(holidays) ? null : holidays;
  const holidaySet = new Set(Array.isArray(holidays) ? holidays : []);
  const restDay = (date: Date): boolean => {
    const override = calendar?.overrides[dateOnly(date)];
    if (override !== undefined) return !override;
    return (
      date.getUTCDay() === 0 ||
      (date.getUTCDay() === 6 && calendar?.workweek !== 6) ||
      holidaySet.has(dateOnly(date))
    );
  };
  let end: Date;
  if (unit === "business_days") {
    end = start;
    let remaining = amount;
    while (remaining > 0) {
      end = addDays(end, 1);
      if (!restDay(end)) remaining -= 1;
    }
  } else if (unit === "days") {
    end = addDays(start, amount);
  } else if (unit === "months") {
    const day = start.getUTCDate();
    end = new Date(Date.UTC(start.getUTCFullYear(), start.getUTCMonth() + amount, day));
    if (end.getUTCDate() !== day)
      end = new Date(Date.UTC(end.getUTCFullYear(), end.getUTCMonth(), 0));
  } else if (unit === "years") {
    const month = start.getUTCMonth();
    end = new Date(Date.UTC(start.getUTCFullYear() + amount, month, start.getUTCDate()));
    if (end.getUTCMonth() !== month)
      end = new Date(Date.UTC(start.getUTCFullYear() + amount, month + 1, 0));
  } else {
    throw new Error("Unsupported deadline unit");
  }
  const suspendedDays =
    typeof input.suspendedDays === "number"
      ? nonNegativeNumber(input.suspendedDays, "suspendedDays", 10_000)
      : 0;
  end = addDays(end, Math.trunc(suspendedDays));
  while (restDay(end)) end = addDays(end, 1);
  const base = baseResult(
    "deadline",
    "calculate",
    localeOf(input.locale),
    rule,
    [],
    [
      "Oddiy ish haftasi kalendari qo‘llanadi; sud yoki maxsus ish tartibi alohida tekshirilishi kerak.",
      "Sud muddatni tiklashi, to‘xtatishi yoki alohida tartib belgilashi mumkin.",
    ],
  );
  return {
    ...base,
    status: "requires_professional_review",
    values: {
      startDate: dateOnly(start),
      endDate: dateOnly(end),
      timezone: "Asia/Tashkent",
      suspendedDays: Math.trunc(suspendedDays),
      calendarId: calendar?.id ?? null,
      calendarVerified:
        calendar !== null &&
        dateOnly(start) >= calendar.validFrom &&
        dateOnly(end) <= calendar.validTo,
      workweek: calendar?.workweek ?? 5,
      calendarCoverage: calendar ? `${calendar.validFrom}/${calendar.validTo}` : "unverified",
      calendarSources: calendar?.sources.map((url) => ({ url })) ?? [],
    },
    formula:
      "period starts on the next day; nonexistent month day becomes month-end; non-working end day rolls forward",
  };
};

export const calculateInheritance = (
  input: Record<string, unknown>,
  rule: RuleSnapshot,
): CalculationOutput => {
  const mandatoryShareMilli = ruleNumber(rule.formula, "mandatoryShareMilli", 1, 1000);
  const spouseShareMilli = ruleNumber(rule.formula, "defaultSpouseCommonPropertyMilli", 0, 1000);
  if (input.representation === true || input.transmission === true) {
    return {
      ...baseResult(
        "inheritance",
        "distribution",
        localeOf(input.locale),
        rule,
        [],
        ["Taqdim qilish huquqi va transmissiya individual huquqiy tekshiruvni talab qiladi."],
      ),
      status: "blocked",
      values: { blocker: "representation_or_transmission_requires_verified_case_rules" },
      formula: "blocked",
    };
  }
  const gross = money(input.grossEstateUzs, "grossEstateUzs");
  const debts = money(input.debtsAndExpensesUzs, "debtsAndExpensesUzs");
  const heirs = positiveInteger(input.heirs, "heirs", 100);
  const commonProperty = input.commonMaritalProperty === true;
  const spouseProperty = commonProperty ? roundedRatio(gross, BigInt(spouseShareMilli), 1000n) : 0n;
  const estateBeforeDebt = gross - spouseProperty;
  const distributable = estateBeforeDebt > debts ? estateBeforeDebt - debts : 0n;
  const legalShare = distributable / BigInt(heirs);
  const mandatoryMinimum = roundedRatio(legalShare, BigInt(mandatoryShareMilli), 1000n);
  const base = baseResult(
    "inheritance",
    "distribution",
    localeOf(input.locale),
    rule,
    [],
    [
      "Vorislar navbati, noloyiq voris, voz kechish, vasiyat va kreditor talablari alohida tekshiriladi.",
      "Er-xotin ulushi faqat nikoh davomida birgalikda orttirilgan umumiy mol-mulk deb tasdiqlangan summaga nisbatan qo‘llanadi.",
    ],
  );
  return {
    ...base,
    status: "requires_professional_review",
    amountUzs: distributable.toString(),
    values: {
      spousePropertyOutsideEstateUzs: spouseProperty.toString(),
      distributableEstateUzs: distributable.toString(),
      equalLegalShareUzs: legalShare.toString(),
      mandatoryShareMinimumUzs: mandatoryMinimum.toString(),
      heirs,
    },
    formula: `(gross property − verified spouse property share − debts/expenses) ÷ heirs; mandatory minimum = legal share × ${mandatoryShareMilli / 10}%`,
  };
};

export const determineJurisdiction = (
  input: Record<string, unknown>,
  rule: RuleSnapshot,
): CalculationOutput => {
  if (
    !ruleBoolean(rule.formula, "civilIndividualDisputes") ||
    rule.formula.connectedCivilEconomic !== "civil" ||
    rule.formula.connectedCivilAdministrative !== "cannot_combine"
  ) {
    throw new Error("Approved jurisdiction decision rule is unsupported");
  }
  const claims = Array.isArray(input.claimTypes) ? input.claimTypes.map(String) : [];
  if (claims.length < 1 || claims.length > 20) throw new Error("claimTypes is invalid");
  const set = new Set(claims);
  let courtType: string;
  let status: CalculationOutput["status"] = "requires_professional_review";
  let explanation: string;
  if (set.has("civil") && set.has("administrative")) {
    courtType = "blocked";
    status = "blocked";
    explanation = "Fuqarolik va ma’muriy talablarni birlashtirishga yo‘l qo‘yilmaydi.";
  } else if (set.has("civil") && set.has("economic")) {
    courtType = "civil";
    explanation = "O‘zaro bog‘liq fuqarolik va iqtisodiy talablar fuqarolik sudida ko‘riladi.";
  } else if (set.size === 1 && set.has("civil")) {
    courtType = "civil";
    explanation =
      "Fuqarolik/oila/mehnat/uy-joy/yer nizosi; taraflardan kamida biri fuqaro bo‘lsa umumiy fuqarolik taalluqliligi qo‘llanishi mumkin.";
  } else {
    courtType = "unverified_case_classification";
    status = "blocked";
    explanation = "Ushbu kombinatsiya uchun tasdiqlangan qoida paketi mavjud emas.";
  }
  const base = baseResult(
    "jurisdiction",
    "determine",
    localeOf(input.locale),
    rule,
    [],
    [
      "Aniq hududiy sud javobgar, mol-mulk, shartnoma va maxsus/mutlaq sudlovlilik faktlariga bog‘liq.",
      "Sudlar katalogi to‘liq tasdiqlanmaguncha aniq sud nomi ko‘rsatilmaydi.",
    ],
  );
  return {
    ...base,
    status,
    values: { courtType, explanation, exactCourt: null },
    formula: "approved subject-matter and connected-claim decision rules",
  };
};

export const calculateMortgage = (
  input: Record<string, unknown>,
  rule: RuleSnapshot,
): CalculationOutput => {
  const price = money(input.propertyPriceUzs, "propertyPriceUzs");
  const downPayment = money(input.downPaymentUzs, "downPaymentUzs");
  if (downPayment >= price) throw new Error("downPaymentUzs must be below propertyPriceUzs");
  const months = positiveInteger(input.months, "months", 600);
  const annualRateBps = nonNegativeNumber(input.annualRateBps, "annualRateBps", 100_000);
  const type = String(input.paymentType);
  if (type !== "annuity" && type !== "differential") throw new Error("Invalid paymentType");
  if (!ruleBoolean(rule.formula, type)) {
    throw new Error(`Approved mortgage rule does not allow ${type}`);
  }
  const principal = price - downPayment;
  if (principal > BigInt(Number.MAX_SAFE_INTEGER))
    throw new Error("Loan exceeds safe amortization range");
  const monthlyRate = annualRateBps / 10_000 / 12;
  const schedule: Array<Record<string, string>> = [];
  let remaining = Number(principal);
  let totalInterest = 0;
  const extra = Number(money(input.monthlyPrepaymentUzs ?? "0", "monthlyPrepaymentUzs"));
  if (extra > 0 && !ruleBoolean(rule.formula, "prepayment")) {
    throw new Error("Approved mortgage rule does not allow prepayment");
  }
  const annuity =
    monthlyRate === 0
      ? remaining / months
      : (remaining * monthlyRate * (1 + monthlyRate) ** months) / ((1 + monthlyRate) ** months - 1);
  const differentialPrincipal = remaining / months;
  for (let period = 1; period <= months && remaining > 0.5; period += 1) {
    const interest = remaining * monthlyRate;
    const scheduledPrincipal =
      type === "annuity" ? Math.max(0, annuity - interest) : differentialPrincipal;
    const principalPaid = Math.min(remaining, scheduledPrincipal + extra);
    const payment = principalPaid + interest;
    remaining = Math.max(0, remaining - principalPaid);
    totalInterest += interest;
    schedule.push({
      period: String(period),
      principalUzs: String(Math.round(principalPaid)),
      interestUzs: String(Math.round(interest)),
      paymentUzs: String(Math.round(payment)),
      remainingUzs: String(Math.round(remaining)),
    });
  }
  const total = Number(principal) + totalInterest;
  const base = baseResult(
    "mortgage",
    "amortization",
    localeOf(input.locale),
    rule,
    [],
    [
      "Foiz stavkasi va bank komissiyalari foydalanuvchi kiritgan shartlardan olinadi; kalkulyator bank taklifi yoki kredit qarori emas.",
      "Sug‘urta, komissiya, kechikish va o‘zgaruvchan stavka kiritilmagan.",
    ],
  );
  return {
    ...base,
    status: "calculated",
    amountUzs: schedule[0]?.paymentUzs ?? "0",
    values: {
      principalUzs: principal.toString(),
      totalInterestUzs: String(Math.round(totalInterest)),
      totalPaymentUzs: String(Math.round(total)),
      actualMonths: schedule.length,
      schedule,
    },
    formula:
      type === "annuity"
        ? "P × r × (1+r)^n ÷ ((1+r)^n−1), with optional principal prepayment"
        : "P ÷ n principal each month + remaining principal × monthly rate",
  };
};
