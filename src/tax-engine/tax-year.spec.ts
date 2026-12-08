import {
  currentTaxYearStart,
  isInTaxYear,
  isSupportedDate,
  isSupportedTaxYear,
  isWeekend,
  taxYearOf,
} from './tax-year.js';

describe('tax year', () => {
  it('treats 18-11-2026 as inside 2026 and not a weekend', () => {
    expect(isInTaxYear('18-11-2026', 2026)).toBe(true);
    expect(isWeekend('18-11-2026')).toBe(false);
  });

  it('treats 06-04-2026 as a Monday inside 2026', () => {
    expect(isWeekend('06-04-2026')).toBe(false);
    expect(isInTaxYear('06-04-2026', 2026)).toBe(true);
  });

  it('treats 05-04-2026 as outside 2026', () => {
    expect(isInTaxYear('05-04-2026', 2026)).toBe(false);
    expect(taxYearOf('05-04-2026')).toBe(2025);
  });

  it('treats 07-11-2026 as a Saturday', () => {
    expect(isWeekend('07-11-2026')).toBe(true);
  });

  it('reads 6 April from the London date, including the BST offset', () => {
    expect(currentTaxYearStart(new Date('2026-04-05T21:00:00Z'))).toBe(2025);
    expect(currentTaxYearStart(new Date('2026-04-05T23:30:00Z'))).toBe(2026);
    expect(currentTaxYearStart(new Date('2027-04-05T21:00:00Z'))).toBe(2026);
    expect(currentTaxYearStart(new Date('2027-04-05T23:30:00Z'))).toBe(2027);
  });

  it('opens 2027 when London reaches 6 April 2027', () => {
    const before = new Date('2027-04-05T21:00:00Z');
    const onTheDay = new Date('2027-04-06T12:00:00Z');
    expect(isSupportedTaxYear(2027, before)).toBe(false);
    expect(isSupportedTaxYear(2027, onTheDay)).toBe(true);
    expect(isSupportedDate('06-04-2027', before)).toBe(false);
    expect(isSupportedDate('06-04-2027', onTheDay)).toBe(true);
  });

  it('rejects 1 January 2026 because that date is in 2025-26', () => {
    expect(
      isSupportedDate('01-01-2026', new Date('2026-12-08T12:00:00Z')),
    ).toBe(false);
  });
});
