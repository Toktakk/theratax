// Noon UTC keeps a @db.Date on the civil day when the session timezone is not UTC.

export function civilDateToNoonUtc(occurredOn: string): Date {
  const [dayText, monthText, yearText] = occurredOn.split('-');
  const day = Number(dayText);
  const month = Number(monthText);
  const year = Number(yearText);
  return new Date(Date.UTC(year, month - 1, day, 12, 0, 0));
}

export function noonUtcToCivilDate(value: Date): string {
  const day = String(value.getUTCDate()).padStart(2, '0');
  const month = String(value.getUTCMonth() + 1).padStart(2, '0');
  const year = String(value.getUTCFullYear());
  return `${day}-${month}-${year}`;
}
