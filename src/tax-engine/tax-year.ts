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

export function londonCalendar(now = new Date()): {
  year: number;
  month: number;
  day: number;
} {
  return londonDateParts(now);
}

export function londonToday(now = new Date()): string {
  const { year, month, day } = londonCalendar(now);
  return `${pad(day)}-${pad(month)}-${year}`;
}

export function calendarMonthKey(year: number, month: number): string {
  return `${year}-${pad(month)}`;
}

export function shiftMonth(
  year: number,
  month: number,
  delta: number,
): { year: number; month: number } {
  const index = year * 12 + (month - 1) + delta;
  const nextYear = Math.floor(index / 12);
  return { year: nextYear, month: index - nextYear * 12 + 1 };
}

function pad(value: number): string {
  return String(value).padStart(2, '0');
}

function utcNoon(iso: string): Date {
  const [year, month, day] = iso.split('-').map((part) => Number(part));
  return new Date(Date.UTC(year, month - 1, day, 12, 0, 0));
}

function inclusiveDays(startIso: string, endIso: string): number {
  const elapsed = utcNoon(endIso).getTime() - utcNoon(startIso).getTime();
  return Math.round(elapsed / 86_400_000) + 1;
}

function monthIndex(year: number, month: number): number {
  return year * 12 + (month - 1);
}

export function taxYearProgress(now = new Date()): number {
  const startYear = currentTaxYearStart(now);
  if (startYear < FIRST_TAX_YEAR) {
    return 0;
  }
  const { start, end } = taxYearWindow(startYear);
  const today = londonCalendar(now);
  const todayIso = `${today.year}-${pad(today.month)}-${pad(today.day)}`;
  if (todayIso < start) {
    return 0;
  }
  if (todayIso > end) {
    return 1;
  }
  return inclusiveDays(start, todayIso) / inclusiveDays(start, end);
}

export function cashflowMonths(now = new Date()): string[] {
  const startYear = currentTaxYearStart(now);
  if (startYear < FIRST_TAX_YEAR) {
    return [];
  }
  const { start, end } = taxYearWindow(startYear);
  const [windowStartYear, windowStartMonth] = start
    .split('-')
    .map((part) => Number(part));
  const [windowEndYear, windowEndMonth] = end
    .split('-')
    .map((part) => Number(part));
  const today = londonCalendar(now);
  const first = monthIndex(windowStartYear, windowStartMonth);
  const lastInYear = monthIndex(windowEndYear, windowEndMonth);
  const last = Math.min(monthIndex(today.year, today.month), lastInYear);
  const from = Math.max(first, last - 5);
  const months: string[] = [];
  for (let index = from; index <= last; index += 1) {
    const year = Math.floor(index / 12);
    months.push(calendarMonthKey(year, index - year * 12 + 1));
  }
  return months;
}
