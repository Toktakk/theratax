# Step 5 — Day pay and tax

Map: [Build plan](02_project_plans.md) Previous: [Step 4](06_step04_enable_validation_pipe.md) Next: [Step 6 — Register and sign in](08_step06_register_and_login.md)

**Pass this step, then continue.** [Step 6](08_step06_register_and_login.md) is the first step that writes a product route.

## Why this step comes first

The day's figures and the tax figures are a contract that tests can lock without a user, without a token, and without a row in the database. If you put the formula in a controller and open the route later, you cannot tell whether a wrong penny came from the formula or from the query.

[Step 10](12_step10_treatment_log.md) is what calls the day's pay formula. [Step 13](15_step13_tax_summary.md) is what calls the tax formula. Those two steps must not write the formula again.

## Not in this step

Do not create `GET /tax/summary`. Do not create `POST /work-days`. In this step the folder holds only functions and test files.

## The idea

A UK tax year runs from 6 April to 5 April. `taxYear` is the calendar year of 6 April. The first rate card is 2026–27, from `06-04-2026` to `05-04-2027`. A later year that is already open uses the latest loaded card when it has no card of its own. The rates on the 2026 card are for England, Wales, and Northern Ireland. The £12,570 allowance is applied in full. It is not tapered at £100,000.

The day's pay does not live inside the tax function. The tax function receives totals that are already summed.

If that day still has no treatment row, `receivedPence` is 0 even when a guarantee is there to show. If there is at least one row, money received is the higher of the treatment total and that day's guarantee. Saturday and Sunday use the weekend guarantee.

Half-away-from-zero rounding is the same for the time charge and for tax. Take the quotient with the fraction cut off. If the remainder times two is greater than or equal to the divisor, add one. The tax divisor is 100. The time-charge divisor is 60.

Band details, the £20,000 example, and the per-band rounding example are in the [contract](api-spec.md). For a year that has its own card, paragraphs 1, 2, and 5 are built from that card and must match the contract, including the dash `–` in `2026–27`. Paragraphs 3 and 4, and the `disclaimer`, are copied as written there.

## Files for this step

```bash
npm install --save-dev vitest@^4.1.2
```

Add this to `scripts` in `package.json`:

```json
"test": "vitest run"
```

Add `"vitest/globals"` to the `types` array in `tsconfig.json`, next to `"node"`.

`vitest.config.ts`

```ts
import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    globals: true,
    environment: 'node',
    include: ['src/**/*.spec.ts'],
  },
});
```

`src/tax-engine/round.ts`

```ts
export function roundHalfAwayFromZero(
  numerator: number,
  denominator: number,
): number {
  const quotient = Math.trunc(numerator / denominator);
  const remainder = numerator % denominator;
  if (remainder * 2 >= denominator) {
    return quotient + 1;
  }
  return quotient;
}
```

`src/tax-engine/rate-cards.ts` holds one card per tax year. `rateCardFor` returns that year's card, or the latest card whose start year is not after the year asked for. `assumptionsFor` builds the five paragraphs from the card that was used.

```ts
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
  'Income counts when a work day has at least one treatment log, including any guarantee top-up. Expenses count when they are logged. Marking an invoice paid does not change these totals.';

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
```

`src/tax-engine/tax-year.ts` reads today in `Europe/London`. The supported range runs from `FIRST_TAX_YEAR` through the tax year that contains that date. `isInTaxYear` checks one requested year. `isSupportedDate` checks that the date's own year is inside the supported range.

```ts
import { FIRST_TAX_YEAR } from './rate-cards.js';

const LONDON = 'Europe/London';

function londonDateParts(now: Date): {
  year: number;
  month: number;
  day: number;
} {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: LONDON,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(now);
  const read = (type: Intl.DateTimeFormatPartTypes) =>
    Number(parts.find((part) => part.type === type)?.value);
  return { year: read('year'), month: read('month'), day: read('day') };
}

export function currentTaxYearStart(now = new Date()): number {
  const { year, month, day } = londonDateParts(now);
  const onOrAfter6April = month > 4 || (month === 4 && day >= 6);
  return onOrAfter6April ? year : year - 1;
}

export function taxYearWindow(startYear: number): {
  start: string;
  end: string;
  periodStart: string;
  periodEnd: string;
  label: string;
} {
  const endYear = startYear + 1;
  const shortEnd = String(endYear).slice(-2);
  return {
    start: `${startYear}-04-06`,
    end: `${endYear}-04-05`,
    periodStart: `06-04-${startYear}`,
    periodEnd: `05-04-${endYear}`,
    label: `${startYear}-${shortEnd}`,
  };
}

export function taxYearOf(occurredOn: string): number {
  const [day, month, year] = occurredOn.split('-').map((part) => Number(part));
  const onOrAfter6April = month > 4 || (month === 4 && day >= 6);
  return onOrAfter6April ? year : year - 1;
}

export function isSupportedTaxYear(
  startYear: number,
  now = new Date(),
): boolean {
  return (
    Number.isInteger(startYear) &&
    startYear >= FIRST_TAX_YEAR &&
    startYear <= currentTaxYearStart(now)
  );
}

export function isoDate(occurredOn: string): string {
  const [day, month, year] = occurredOn.split('-');
  return `${year}-${month}-${day}`;
}

export function isInTaxYear(occurredOn: string, startYear: number): boolean {
  const iso = isoDate(occurredOn);
  const { start, end } = taxYearWindow(startYear);
  return iso >= start && iso <= end;
}

export function isSupportedDate(occurredOn: string, now = new Date()): boolean {
  return isSupportedTaxYear(taxYearOf(occurredOn), now);
}

export function isWeekend(occurredOn: string): boolean {
  const [day, month, year] = occurredOn.split('-').map((part) => Number(part));
  const utc = new Date(Date.UTC(year, month - 1, day, 12, 0, 0));
  const weekday = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Europe/London',
    weekday: 'short',
  }).format(utc);
  return weekday === 'Sat' || weekday === 'Sun';
}
```

Noon UTC on a civil date does not cross a day in London, so it can be the point you read the weekday from.

`src/tax-engine/day-pay.ts`

```ts
export interface DayPayInput {
  earnedPence: number;
  logCount: number;
  weekend: boolean;
  weekdayGuaranteePence: number;
  weekendGuaranteePence: number;
}

export interface DayPay {
  guaranteePence: number;
  receivedPence: number;
  topUpPence: number;
}

export function calculateDayPay(input: DayPayInput): DayPay {
  const guaranteePence = input.weekend
    ? input.weekendGuaranteePence
    : input.weekdayGuaranteePence;
  if (input.logCount === 0) {
    return { guaranteePence, receivedPence: 0, topUpPence: 0 };
  }
  const receivedPence = Math.max(input.earnedPence, guaranteePence);
  return {
    guaranteePence,
    receivedPence,
    topUpPence: receivedPence - input.earnedPence,
  };
}
```

`src/tax-engine/treatment-amount.ts`

```ts
import { roundHalfAwayFromZero } from './round.js';

export function treatmentBasePence(
  hourlyRatePence: number,
  hours: number,
  minutes: number,
): number {
  const totalMinutes = hours * 60 + minutes;
  return roundHalfAwayFromZero(hourlyRatePence * totalMinutes, 60);
}
```

`src/tax-engine/calculate-tax.ts`

```ts
import { assumptionsFor, rateCardFor } from './rate-cards.js';
import { roundHalfAwayFromZero } from './round.js';
import { taxYearWindow } from './tax-year.js';

export interface TaxCalculationInput {
  incomePence: number;
  allowableExpensesPence: number;
}

export interface TaxSummary {
  taxYear: string;
  periodStart: string;
  periodEnd: string;
  incomePence: number;
  allowableExpensesPence: number;
  netProfitPence: number;
  taxableProfitPence: number;
  incomeTaxPence: number;
  class4NationalInsurancePence: number;
  estimatedTaxOwedPence: number;
  class2: {
    treatedAsPaid: boolean;
    voluntaryWeeklyPence: number;
  };
  assumptions: string[];
  disclaimer: string;
}

export const DISCLAIMER =
  'TheraTax produces estimated tax figures for planning purposes only and is not a substitute for formal accounting or tax advice.';

function sliceBetween(
  profitPence: number,
  fromPence: number,
  toPence: number,
): number {
  return Math.max(0, Math.min(profitPence, toPence) - fromPence);
}

function sliceAbove(profitPence: number, fromPence: number): number {
  return Math.max(0, profitPence - fromPence);
}

export function calculateTaxSummary(
  input: TaxCalculationInput,
  startYear: number,
): TaxSummary {
  const card = rateCardFor(startYear);
  const bounds = taxYearWindow(startYear);
  const netProfitPence = input.incomePence - input.allowableExpensesPence;
  const taxableProfitPence = Math.max(0, netProfitPence);
  const basicSlice = sliceBetween(
    taxableProfitPence,
    card.personalAllowancePence,
    card.basicRateLimitPence,
  );
  const higherSlice = sliceBetween(
    taxableProfitPence,
    card.basicRateLimitPence,
    card.additionalRateLimitPence,
  );
  const additionalSlice = sliceAbove(
    taxableProfitPence,
    card.additionalRateLimitPence,
  );
  const incomeTaxPence =
    roundHalfAwayFromZero(basicSlice * card.basicRatePercent, 100) +
    roundHalfAwayFromZero(higherSlice * card.higherRatePercent, 100) +
    roundHalfAwayFromZero(additionalSlice * card.additionalRatePercent, 100);
  const class4NationalInsurancePence =
    roundHalfAwayFromZero(basicSlice * card.class4MainPercent, 100) +
    roundHalfAwayFromZero(
      sliceAbove(taxableProfitPence, card.basicRateLimitPence) *
        card.class4UpperPercent,
      100,
    );

  return {
    taxYear: bounds.label,
    periodStart: bounds.periodStart,
    periodEnd: bounds.periodEnd,
    incomePence: input.incomePence,
    allowableExpensesPence: input.allowableExpensesPence,
    netProfitPence,
    taxableProfitPence,
    incomeTaxPence,
    class4NationalInsurancePence,
    estimatedTaxOwedPence: incomeTaxPence + class4NationalInsurancePence,
    class2: {
      treatedAsPaid: taxableProfitPence >= card.class2ThresholdPence,
      voluntaryWeeklyPence: card.class2WeeklyPence,
    },
    assumptions: assumptionsFor(startYear),
    disclaimer: DISCLAIMER,
  };
}
```

`src/tax-engine/day-pay.spec.ts` must have these four cases:

- No row on the work day: `guaranteePence` is `10000`, `receivedPence` is `0`, `topUpPence` is `0`
- Treatment total `3750`, one row, a weekday: `receivedPence` is `10000`, `topUpPence` is `6250`
- Treatment total `15000`, one row, a weekday: `receivedPence` is `15000`, `topUpPence` is `0`
- Treatment total `3750`, one row, a weekend: `guaranteePence` is `15000`, `receivedPence` is `15000`

`src/tax-engine/treatment-amount.spec.ts` locks 90 minutes at 2500 pence an hour to `3750`, and 1 minute at the same rate to `42`, because the remainder rounds up.

`src/tax-engine/tax-year.spec.ts` locks that `18-11-2026` is in year `2026` and is not a weekend, `06-04-2026` is a Monday so it is not a weekend, `05-04-2026` is outside year `2026`, and `07-11-2026` is a Saturday. It also locks the London clock: 21:00 UTC on 5 April 2026 is still tax year 2025, and 23:30 UTC that evening is 6 April 2026.

`src/tax-engine/calculate-tax.spec.ts` locks the three cases in the contract, each called with start year `2026`:

- Profit of £20,000: `incomeTaxPence` is `148600`, `class4NationalInsurancePence` is `44580`, `estimatedTaxOwedPence` is `193180`, Class 2 is treated as paid, `assumptions` has length 5, and `disclaimer` matches the whole sentence
- Profit of `5027025`: Income Tax `754010`, Class 4 `226201`, estimated total `980211`
- Income `100000`, expenses `250000`: `netProfitPence` is `-150000`, tax is 0, Class 2 is not treated as paid

A call with start year `2027` still uses the 2026 card. `taxYear` is `2027-28`, the tax figures match the £20,000 case, and paragraph 1 says the 2026–27 rates are used because 2027–28 rates are not loaded.

## Commands you run

```bash
npm test
```

From Postman:

```text
GET {{baseUrl}}/tax/summary?taxYear=2026
```

## What you should see

The tests for day pay, the time charge, the weekday, and tax all pass.

`GET /tax/summary` is not yet a tax-summary answer. If you get `404` or `Cannot GET /tax/summary`, the route does not exist yet, which is the correct result for this step. The app on port 3000 still answers `TheraTax. Calm books. Clear mind.` at `GET /`.

## If this fails

- `193181` or `193179`: you rounded once at the end of the formula, or you used pounds as a decimal. Multiply in pence, then round each band.
- Class 4 for the `5027025` case is `226200`: a remainder of 50 was not rounded up. The condition is that the remainder times two is greater than or equal to the divisor.
- 1 minute gives `41`: you only truncated. A remainder of `40` against a divisor of `60` must go up to `42`.
- A Saturday is counted as a weekday: `isWeekend` is not reading the day in the London zone, or you built a `Date` at UTC midnight and crossed the day.
- `assumptions` is not length 5, or the disclaimer does not match: compare characters with the contract, including the dash `–` in `2026–27`.
- A test cannot find the module: imports in the test file must end in `.js`.

**Pass this step, then continue.** [Step 6](08_step06_register_and_login.md) is the first step that writes a product route.
