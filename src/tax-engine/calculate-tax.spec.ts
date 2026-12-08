import { calculateTaxSummary, DISCLAIMER } from './calculate-tax.js';
import { assumptionsFor } from './rate-cards.js';

const RATES_2026 =
  'Rates are for England, Wales, and Northern Ireland for 2026–27. Scottish Income Tax is not applied.';

describe('calculateTaxSummary', () => {
  it('taxes a profit of £20,000 with the 2026 card', () => {
    const summary = calculateTaxSummary(
      { incomePence: 2_000_000, allowableExpensesPence: 0 },
      2026,
    );
    expect(summary.taxYear).toBe('2026-27');
    expect(summary.periodStart).toBe('06-04-2026');
    expect(summary.periodEnd).toBe('05-04-2027');
    expect(summary.incomeTaxPence).toBe(148600);
    expect(summary.class4NationalInsurancePence).toBe(44580);
    expect(summary.estimatedTaxOwedPence).toBe(193180);
    expect(summary.class2.treatedAsPaid).toBe(true);
    expect(summary.assumptions).toHaveLength(5);
    expect(summary.assumptions[0]).toBe(RATES_2026);
    expect(summary.disclaimer).toBe(DISCLAIMER);
  });

  it('rounds the 5027025 case half away from zero', () => {
    const summary = calculateTaxSummary(
      { incomePence: 5_027_025, allowableExpensesPence: 0 },
      2026,
    );
    expect(summary.incomeTaxPence).toBe(754010);
    expect(summary.class4NationalInsurancePence).toBe(226201);
    expect(summary.estimatedTaxOwedPence).toBe(980211);
  });

  it('keeps a loss negative and charges no tax', () => {
    const summary = calculateTaxSummary(
      { incomePence: 100_000, allowableExpensesPence: 250_000 },
      2026,
    );
    expect(summary.netProfitPence).toBe(-150000);
    expect(summary.incomeTaxPence).toBe(0);
    expect(summary.class4NationalInsurancePence).toBe(0);
    expect(summary.estimatedTaxOwedPence).toBe(0);
    expect(summary.class2.treatedAsPaid).toBe(false);
  });

  it('uses the 2026 card for 2027 until a 2027 card exists', () => {
    const summary = calculateTaxSummary(
      { incomePence: 2_000_000, allowableExpensesPence: 0 },
      2027,
    );
    expect(summary.taxYear).toBe('2027-28');
    expect(summary.periodStart).toBe('06-04-2027');
    expect(summary.periodEnd).toBe('05-04-2028');
    expect(summary.incomeTaxPence).toBe(148600);
    expect(summary.assumptions[0]).toBe(
      'Rates are for England, Wales, and Northern Ireland for 2026–27, used because 2027–28 rates are not loaded. Scottish Income Tax is not applied.',
    );
    expect(assumptionsFor(2026)[0]).toBe(RATES_2026);
  });
});
