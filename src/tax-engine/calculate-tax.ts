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
