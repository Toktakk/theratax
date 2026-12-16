import {
  EXPENSE_CATEGORIES,
  countsTowardTax,
  expenseCategory,
} from './expense-categories.js';

describe('expense categories', () => {
  it('keeps every id unique', () => {
    const ids = EXPENSE_CATEGORIES.map((category) => category.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('counts allowable costs and the business share, and skips personal costs', () => {
    expect(countsTowardTax('treatment_supplies')).toBe(true);
    expect(countsTowardTax('phone_internet')).toBe(true);
    expect(countsTowardTax('use_of_home')).toBe(true);
    expect(countsTowardTax('travel')).toBe(true);
    expect(countsTowardTax('unknown')).toBe(false);
  });

  it('keeps travel as a business share', () => {
    expect(expenseCategory('travel')?.treatment).toBe('business_share');
    expect(expenseCategory('room_hire')?.treatment).toBe('allowable');
  });

  it('counts the extra therapist costs in full, and keeps the exclusions in the hint', () => {
    const ids = [
      'uniform',
      'cleaning_and_waste',
      'music_licence',
      'dbs_check',
      'loan_interest',
      'staff_and_cover',
      'overnight_stay',
    ] as const;

    for (const id of ids) {
      expect(expenseCategory(id)?.treatment).toBe('allowable');
      expect(countsTowardTax(id)).toBe(true);
    }

    expect(expenseCategory('uniform')?.hint).toContain('Ordinary clothes');
    expect(expenseCategory('music_licence')?.hint).toContain(
      'personal streaming subscription',
    );
    expect(expenseCategory('dbs_check')?.hint).toContain(
      'the work does not require',
    );
    expect(expenseCategory('loan_interest')?.hint).toContain(
      'Repayments of the amount borrowed',
    );
    expect(expenseCategory('staff_and_cover')?.hint).toContain(
      'employer National Insurance',
    );
    expect(expenseCategory('overnight_stay')?.hint).toContain('Coffee');
    expect(expenseCategory('travel')?.hint).toContain(
      'Coffee and ordinary meals are not travel',
    );
  });
});
