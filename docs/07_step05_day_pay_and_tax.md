# Step 5 — Day pay and tax

Map: [Build plan](02_project_plans.md) Previous: [Step 4](06_step04_enable_validation_pipe.md) Next: [Step 6 — Register and sign in](08_step06_register_and_login.md)

## Why this step comes first

The day's figures and the tax figures are a contract that tests can lock without a user, without a token, and without a row in the database. If you put the formula in a controller and open the route later, you cannot tell whether a wrong penny came from the formula or from the query.

[Step 10](12_step10_treatment_log.md) is what calls the day's pay formula. [Step 13](15_step13_tax_summary.md) is what calls the tax formula. Those two steps must not write the formula again.

## Not in this step

Do not create `GET /tax/summary`. Do not create `POST /work-days`. In this step the folder holds only functions and test files.

## The idea

Tax year 2026–27 is `06-04-2026` to `05-04-2027`. The rates are for England, Wales, and Northern Ireland. The £12,570 allowance is applied in full. It is not tapered at £100,000.

The day's pay does not live inside the tax function. The tax function receives totals that are already summed.

If that day still has no treatment row, `receivedPence` is 0 even when a guarantee is there to show. If there is at least one row, money received is the higher of the treatment total and that day's guarantee. Saturday and Sunday use the weekend guarantee.

Half-away-from-zero rounding is the same for the time charge and for tax. Take the quotient with the fraction cut off. If the remainder times two is greater than or equal to the divisor, add one. The tax divisor is 100. The time-charge divisor is 60.

Band details, the £20,000 example, and the per-band rounding example are in the [contract](api-spec.md). Copy the characters of the five `assumptions` and the `disclaimer` from there.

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

`src/tax-engine/tax-year.ts`

```ts
const TAX_YEAR_START = '2026-04-06';
const TAX_YEAR_END = '2027-04-05';

export function isoDate(occurredOn: string): string {
  const [day, month, year] = occurredOn.split('-');
  return `${year}-${month}-${day}`;
}

export function isInTaxYear(occurredOn: string): boolean {
  const iso = isoDate(occurredOn);
  return iso >= TAX_YEAR_START && iso <= TAX_YEAR_END;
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
import { roundHalfAwayFromZero } from './round.js';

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
    voluntaryWeeklyPence: 365;
  };
  assumptions: string[];
  disclaimer: string;
}

const PERSONAL_ALLOWANCE_PENCE = 1_257_000;
const BASIC_RATE_LIMIT_PENCE = 5_027_000;
const ADDITIONAL_RATE_LIMIT_PENCE = 12_514_000;
const CLASS2_THRESHOLD_PENCE = 710_500;

const ASSUMPTIONS = [
  'Rates are for England, Wales, and Northern Ireland for 2026–27. Scottish Income Tax is not applied.',
  "Trading profit is treated as the user's only income. The personal allowance of £12,570 is applied in full and is not tapered.",
  'Income counts when a work day has at least one treatment log, including any guarantee top-up. Expenses count when they are logged. Marking an invoice paid does not change these totals.',
  'Student loans, pension contributions, Marriage Allowance, and other reliefs are not applied.',
  'Class 2 National Insurance is not included in estimated tax owed. At or above £7,105 it is treated as paid. Below that, voluntary Class 2 is £3.65 a week and is not added here.',
];

const DISCLAIMER =
  'TheraTax produces estimated tax figures for planning purposes only and is not a substitute for formal accounting or tax advice.';

function sliceBetween(profitPence: number, fromPence: number, toPence: number): number {
  return Math.max(0, Math.min(profitPence, toPence) - fromPence);
}

function sliceAbove(profitPence: number, fromPence: number): number {
  return Math.max(0, profitPence - fromPence);
}

export function calculateTaxSummary(input: TaxCalculationInput): TaxSummary {
  const netProfitPence = input.incomePence - input.allowableExpensesPence;
  const taxableProfitPence = Math.max(0, netProfitPence);
  const basicSlice = sliceBetween(
    taxableProfitPence,
    PERSONAL_ALLOWANCE_PENCE,
    BASIC_RATE_LIMIT_PENCE,
  );
  const higherSlice = sliceBetween(
    taxableProfitPence,
    BASIC_RATE_LIMIT_PENCE,
    ADDITIONAL_RATE_LIMIT_PENCE,
  );
  const additionalSlice = sliceAbove(taxableProfitPence, ADDITIONAL_RATE_LIMIT_PENCE);
  const incomeTaxPence =
    roundHalfAwayFromZero(basicSlice * 20, 100) +
    roundHalfAwayFromZero(higherSlice * 40, 100) +
    roundHalfAwayFromZero(additionalSlice * 45, 100);
  const class4NationalInsurancePence =
    roundHalfAwayFromZero(basicSlice * 6, 100) +
    roundHalfAwayFromZero(sliceAbove(taxableProfitPence, BASIC_RATE_LIMIT_PENCE) * 2, 100);

  return {
    taxYear: '2026-27',
    periodStart: '06-04-2026',
    periodEnd: '05-04-2027',
    incomePence: input.incomePence,
    allowableExpensesPence: input.allowableExpensesPence,
    netProfitPence,
    taxableProfitPence,
    incomeTaxPence,
    class4NationalInsurancePence,
    estimatedTaxOwedPence: incomeTaxPence + class4NationalInsurancePence,
    class2: {
      treatedAsPaid: taxableProfitPence >= CLASS2_THRESHOLD_PENCE,
      voluntaryWeeklyPence: 365,
    },
    assumptions: ASSUMPTIONS,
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

`src/tax-engine/tax-year.spec.ts` locks that `18-11-2026` is in the year and is not a weekend, `06-04-2026` is a Monday so it is not a weekend, `05-04-2026` is outside the year, and `07-11-2026` is a Saturday.

`src/tax-engine/calculate-tax.spec.ts` locks the three cases in the contract:

- Profit of £20,000: `incomeTaxPence` is `148600`, `class4NationalInsurancePence` is `44580`, `estimatedTaxOwedPence` is `193180`, Class 2 is treated as paid, `assumptions` has length 5, and `disclaimer` matches the whole sentence
- Profit of `5027025`: Income Tax `754010`, Class 4 `226201`, estimated total `980211`
- Income `100000`, expenses `250000`: `netProfitPence` is `-150000`, tax is 0, Class 2 is not treated as paid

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
