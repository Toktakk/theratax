import { treatmentBasePence } from './treatment-amount.js';

describe('treatmentBasePence', () => {
  it('charges 90 minutes at 2500 pence an hour as 3750', () => {
    expect(treatmentBasePence(2500, 1, 30)).toBe(3750);
  });

  it('rounds one minute at 2500 pence an hour up to 42', () => {
    expect(treatmentBasePence(2500, 0, 1)).toBe(42);
  });
});
