export type RateCard = {
  startYear: number;
  personalAllowancePence: number;
  basicRateLimitPence: number;
  additionalRateLimitPence: number;
  basicRatePercent: number;
  higherRatePercent: number;
  additionalRatePercent: number;
  class4MainPercent: number;
  class4UpperPercent: number;
  class2ThresholdPence: number;
  class2WeeklyPence: number;
};

export const RATE_CARDS: RateCard[] = [
  {
    startYear: 2026,
    personalAllowancePence: 1_257_000,
    basicRateLimitPence: 5_027_000,
    additionalRateLimitPence: 12_514_000,
    basicRatePercent: 20,
    higherRatePercent: 40,
    additionalRatePercent: 45,
    class4MainPercent: 6,
    class4UpperPercent: 2,
    class2ThresholdPence: 710_500,
    class2WeeklyPence: 365,
  },
];

export const FIRST_TAX_YEAR = Math.min(
  ...RATE_CARDS.map((card) => card.startYear),
);

const EN_DASH = '\u2013';

export function rateCardFor(startYear: number): RateCard {
  const exact = RATE_CARDS.find((card) => card.startYear === startYear);
  if (exact) {
    return exact;
  }
  const earlier = RATE_CARDS.filter((card) => card.startYear <= startYear).sort(
    (left, right) => right.startYear - left.startYear,
  );
  const latest = earlier[0];
  if (!latest) {
    throw new Error(`No rate card for ${startYear}`);
  }
  return latest;
}

export function assumptionYearLabel(startYear: number): string {
  const shortEnd = String(startYear + 1).slice(-2);
  return `${startYear}${EN_DASH}${shortEnd}`;
}

export function formatPounds(pence: number): string {
  const negative = pence < 0;
  const abs = Math.abs(pence);
  const pounds = Math.trunc(abs / 100);
  const remainder = abs % 100;
  const grouped = pounds.toLocaleString('en-GB');
  const body =
    remainder === 0
      ? `£${grouped}`
      : `£${grouped}.${String(remainder).padStart(2, '0')}`;
  return negative ? `-${body}` : body;
}

const ASSUMPTION_INCOME =
  'Income counts when a work day has at least one treatment log, including any guarantee top-up. Allowable expenses count when they are logged, including the business share entered for phone, home, and travel. Personal costs do not reduce these totals. Marking an invoice paid does not change them.';

const ASSUMPTION_RELIEFS =
  'Student loans, pension contributions, Marriage Allowance, and other reliefs are not applied.';

export function assumptionsFor(requestedStartYear: number): string[] {
  const card = rateCardFor(requestedStartYear);
  const cardLabel = assumptionYearLabel(card.startYear);
  const requestedLabel = assumptionYearLabel(requestedStartYear);
  const ratesSentence =
    card.startYear === requestedStartYear
      ? `Rates are for England, Wales, and Northern Ireland for ${cardLabel}. Scottish Income Tax is not applied.`
      : `Rates are for England, Wales, and Northern Ireland for ${cardLabel}, used because ${requestedLabel} rates are not loaded. Scottish Income Tax is not applied.`;
  return [
    ratesSentence,
    `Trading profit is treated as the user's only income. The personal allowance of ${formatPounds(card.personalAllowancePence)} is applied in full and is not tapered.`,
    ASSUMPTION_INCOME,
    ASSUMPTION_RELIEFS,
    `Class 2 National Insurance is not included in estimated tax owed. At or above ${formatPounds(card.class2ThresholdPence)} it is treated as paid. Below that, voluntary Class 2 is ${formatPounds(card.class2WeeklyPence)} a week and is not added here.`,
  ];
}
