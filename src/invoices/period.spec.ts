import { resolvePeriod } from './period.js';

describe('resolvePeriod', () => {
  it('keeps a day period on that day', () => {
    expect(resolvePeriod('day', '18-11-2026')).toEqual({
      periodStart: '18-11-2026',
      periodEnd: '18-11-2026',
    });
  });

  it('uses the Monday to Sunday week of 18-11-2026', () => {
    expect(resolvePeriod('week', '18-11-2026')).toEqual({
      periodStart: '16-11-2026',
      periodEnd: '22-11-2026',
    });
  });

  it('keeps the week of 6 April 2026 inside that tax year', () => {
    expect(resolvePeriod('week', '06-04-2026')).toEqual({
      periodStart: '06-04-2026',
      periodEnd: '12-04-2026',
    });
  });

  it('clips the week of 5 April 2027 to that last day', () => {
    expect(resolvePeriod('week', '05-04-2027')).toEqual({
      periodStart: '05-04-2027',
      periodEnd: '05-04-2027',
    });
  });

  it('clips April 2026 to the tax year start', () => {
    expect(resolvePeriod('month', '18-04-2026')).toEqual({
      periodStart: '06-04-2026',
      periodEnd: '30-04-2026',
    });
  });

  it('clips April 2027 to the tax year end', () => {
    expect(resolvePeriod('month', '02-04-2027')).toEqual({
      periodStart: '01-04-2027',
      periodEnd: '05-04-2027',
    });
  });
});
