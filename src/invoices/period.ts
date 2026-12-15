import { isoDate, taxYearOf, taxYearWindow } from '../tax-engine/tax-year.js';
import { civilDateToNoonUtc, noonUtcToCivilDate } from '../work-days/dates.js';

export type PeriodKind = 'day' | 'week' | 'month';

const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

export function addCivilDays(civil: string, delta: number): string {
  const shifted = civilDateToNoonUtc(civil);
  shifted.setUTCDate(shifted.getUTCDate() + delta);
  return noonUtcToCivilDate(shifted);
}

export function resolvePeriod(
  kind: PeriodKind,
  anchor: string,
): { periodStart: string; periodEnd: string } {
  if (kind === 'day') {
    return clip(anchor, anchor, anchor);
  }
  if (kind === 'week') {
    const monday = addCivilDays(anchor, -weekdayIndex(anchor));
    return clip(monday, addCivilDays(monday, 6), anchor);
  }
  const [, monthText, yearText] = anchor.split('-');
  const month = Number(monthText);
  const year = Number(yearText);
  const first = `01-${pad(month)}-${year}`;
  const last = noonUtcToCivilDate(new Date(Date.UTC(year, month, 0, 12, 0, 0)));
  return clip(first, last, anchor);
}

function clip(
  start: string,
  end: string,
  anchor: string,
): { periodStart: string; periodEnd: string } {
  const window = taxYearWindow(taxYearOf(anchor));
  return {
    periodStart: later(start, window.periodStart),
    periodEnd: earlier(end, window.periodEnd),
  };
}

function later(left: string, right: string): string {
  return isoDate(left) >= isoDate(right) ? left : right;
}

function earlier(left: string, right: string): string {
  return isoDate(left) <= isoDate(right) ? left : right;
}

function weekdayIndex(civil: string): number {
  const weekday = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Europe/London',
    weekday: 'short',
  }).format(civilDateToNoonUtc(civil));
  const index = WEEKDAYS.indexOf(weekday);
  if (index < 0) {
    throw new Error(`Unrecognised weekday ${weekday}`);
  }
  return index;
}

function pad(value: number): string {
  return String(value).padStart(2, '0');
}
