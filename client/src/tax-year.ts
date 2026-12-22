export const FIRST_TAX_YEAR = 2026

const LONDON = 'Europe/London'

function pad(value: number): string {
  return String(value).padStart(2, '0')
}

export function londonCalendar(now = new Date()): {
  year: number
  month: number
  day: number
} {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: LONDON,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(now)
  const read = (type: Intl.DateTimeFormatPartTypes) =>
    Number(parts.find((part) => part.type === type)?.value)
  return { year: read('year'), month: read('month'), day: read('day') }
}

export function currentTaxYearStart(now = new Date()): number {
  const { year, month, day } = londonCalendar(now)
  const onOrAfter6April = month > 4 || (month === 4 && day >= 6)
  return onOrAfter6April ? year : year - 1
}

export function taxYearLabel(startYear: number): string {
  return `${startYear}-${String(startYear + 1).slice(-2)}`
}

export function taxYearWindow(startYear: number): {
  periodStart: string
  periodEnd: string
  label: string
} {
  return {
    periodStart: `06-04-${startYear}`,
    periodEnd: `05-04-${startYear + 1}`,
    label: taxYearLabel(startYear),
  }
}

export function taxYearOf(day: number, month: number, year: number): number {
  const onOrAfter6April = month > 4 || (month === 4 && day >= 6)
  return onOrAfter6April ? year : year - 1
}

export function taxYearOfApiDate(occurredOn: string): number | null {
  const match = /^(\d{2})-(\d{2})-(\d{4})$/.exec(occurredOn)
  if (!match) return null
  return taxYearOf(Number(match[1]), Number(match[2]), Number(match[3]))
}

export function isSupportedTaxYear(startYear: number, now = new Date()): boolean {
  return (
    Number.isInteger(startYear) &&
    startYear >= FIRST_TAX_YEAR &&
    startYear <= currentTaxYearStart(now)
  )
}

export function supportedTaxYears(now = new Date()): number[] {
  const current = currentTaxYearStart(now)
  if (current < FIRST_TAX_YEAR) return []
  const years: number[] = []
  for (let year = FIRST_TAX_YEAR; year <= current; year += 1) {
    years.push(year)
  }
  return years
}

export function defaultTaxYear(now = new Date()): number {
  const years = supportedTaxYears(now)
  return years[years.length - 1] ?? FIRST_TAX_YEAR
}

/** Browser date field for a new expense in the selected year. */
export function defaultExpenseDateInput(taxYear: number, now = new Date()): string {
  const today = londonCalendar(now)
  if (taxYearOf(today.day, today.month, today.year) === taxYear) {
    return `${today.year}-${pad(today.month)}-${pad(today.day)}`
  }
  return `${taxYear}-04-06`
}

export function taxYearKeyDates(startYear: number): {
  yearEnds: string
  fileAndPay: string
  secondPayment: string
} {
  return {
    yearEnds: `5 April ${startYear + 1}`,
    fileAndPay: `31 January ${startYear + 2}`,
    secondPayment: `31 July ${startYear + 2}`,
  }
}

export function setAsideDeadline(startYear: number): string {
  return `31 Jan ${startYear + 2}`
}
