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
