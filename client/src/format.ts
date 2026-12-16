const SHORT_MONTHS = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
] as const

const LONG_MONTHS = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
] as const

const WEEKDAYS = [
  'Sunday',
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
] as const

/** Pounds on screen, always two decimal places. 2000 pence is £20.00. */
export function formatPounds(pence: number): string {
  if (!Number.isFinite(pence)) return '£0.00'
  const negative = pence < 0
  const abs = Math.abs(Math.trunc(pence))
  const pounds = Math.trunc(abs / 100)
  const remainder = abs % 100
  const body = `£${pounds.toLocaleString('en-GB')}.${String(remainder).padStart(2, '0')}`
  return negative ? `-${body}` : body
}

/**
 * A pounds field and a pence field of 0 to 99, read as integers.
 * 65 and 10 is 6510. Do not use Number("65.10") * 100.
 */
export function penceFromParts(pounds: number, pence: number): number {
  return pounds * 100 + pence
}

/** A browser date field, YYYY-MM-DD, as DD-MM-YYYY. Invalid dates are null. */
export function browserDateToApi(value: string): string | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value)
  if (!match) return null
  const year = Number(match[1])
  const month = Number(match[2])
  const day = Number(match[3])
  const probe = new Date(Date.UTC(year, month - 1, day))
  if (
    probe.getUTCFullYear() !== year ||
    probe.getUTCMonth() !== month - 1 ||
    probe.getUTCDate() !== day
  ) {
    return null
  }
  return `${match[3]}-${match[2]}-${match[1]}`
}

/** Integer percent change against a previous total, rounded half away from zero. */
export function percentChange(current: number, previous: number): number {
  if (!Number.isFinite(current) || !Number.isFinite(previous) || previous <= 0) return 0
  const numerator = (current - previous) * 100
  const negative = numerator < 0
  const absNumerator = Math.abs(numerator)
  const quotient = Math.trunc(absNumerator / previous)
  const remainder = absNumerator % previous
  const rounded = remainder * 2 >= previous ? quotient + 1 : quotient
  return negative ? -rounded : rounded
}

/** A fraction such as 0.65 as an integer percent, rounded half away from zero. */
export function integerPercent(fraction: number): number {
  if (!Number.isFinite(fraction)) return 0
  const scaled = fraction * 100
  const sign = scaled < 0 ? -1 : 1
  return sign * Math.round(Math.abs(scaled))
}

type CivilDate = {
  day: number
  month: number
  year: number
}

function civilDate(value: string): CivilDate | null {
  const match = /^(\d{2})-(\d{2})-(\d{4})$/.exec(value)
  if (!match) return null
  const day = Number(match[1])
  const month = Number(match[2])
  const year = Number(match[3])
  const probe = new Date(Date.UTC(year, month - 1, day))
  if (
    probe.getUTCFullYear() !== year ||
    probe.getUTCMonth() !== month - 1 ||
    probe.getUTCDate() !== day
  ) {
    return null
  }
  return { day, month, year }
}

/** `18-11-2026` as `Wednesday, 18 November`. */
export function greetingDate(today: string): string {
  const civil = civilDate(today)
  if (!civil) return today
  const weekday = WEEKDAYS[new Date(Date.UTC(civil.year, civil.month - 1, civil.day, 12)).getUTCDay()]
  return `${weekday}, ${civil.day} ${LONG_MONTHS[civil.month - 1]}`
}

/** `16-12-2026` as `6 Apr – 16 Dec`. */
export function taxYearSoFar(today: string): string {
  const civil = civilDate(today)
  if (!civil) return '6 Apr'
  return `6 Apr – ${civil.day} ${SHORT_MONTHS[civil.month - 1]}`
}

/** `18-11-2026` as `18 Nov 2026`. */
export function displayDate(value: string): string {
  const civil = civilDate(value)
  if (!civil) return value
  return `${civil.day} ${SHORT_MONTHS[civil.month - 1]} ${civil.year}`
}

/** `2026-11` as `Nov`, with the full name kept for the chart label. */
export function cashMonthLabel(month: string): { short: string; full: string } {
  const match = /^(\d{4})-(\d{2})$/.exec(month)
  if (!match) return { short: month, full: month }
  const index = Number(match[2]) - 1
  const name = SHORT_MONTHS[index]
  const long = LONG_MONTHS[index]
  if (!name || !long) return { short: month, full: month }
  return { short: name, full: `${long} ${match[1]}` }
}
