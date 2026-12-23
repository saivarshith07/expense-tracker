import type { Period } from './types.ts'

const pad = (n: number) => String(n).padStart(2, '0')

/** Today on this device, not in UTC. */
export function todayISO(now = new Date()): string {
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`
}

export const monthOf = (date: string): Period => date.slice(0, 7)
export const yearOf = (date: string): Period => date.slice(0, 4)
export const dayOf = (date: string): number => Number(date.slice(8, 10))
export const isMonth = (period: Period) => period.length === 7
export const isInPeriod = (date: string, period: Period) => date.startsWith(`${period}-`)

export function isValidPeriod(text: string | null | undefined): text is Period {
  return !!text && /^[12]\d{3}(-(0[1-9]|1[0-2]))?$/.test(text)
}

export function shiftPeriod(period: Period, by: number): Period {
  const year = Number(period.slice(0, 4))
  if (!isMonth(period)) return String(year + by)
  const months = year * 12 + Number(period.slice(5)) - 1 + by
  return `${Math.floor(months / 12)}-${pad((months % 12) + 1)}`
}

const localDate = (iso: string) => {
  const [y = 1970, m = 1, d = 1] = iso.split('-').map(Number)
  return new Date(y, m - 1, d)
}

export function periodLabel(period: Period): string {
  if (!isMonth(period)) return period
  return localDate(`${period}-01`).toLocaleDateString(undefined, { month: 'long', year: 'numeric' })
}

/** The month's name, with its year only when that isn't this year. */
export function monthName(month: Period, today = todayISO()): string {
  const sameYear = yearOf(month) === yearOf(today)
  return localDate(`${month}-01`).toLocaleDateString(undefined, {
    month: 'long', ...(sameYear ? {} : { year: 'numeric' }),
  })
}

/** "Today", "Yesterday", or the weekday and date: the heading over one day's expenses. */
export function dayLabel(date: string, today = todayISO()): string {
  if (date === today) return 'Today'
  const yesterday = localDate(today)
  yesterday.setDate(yesterday.getDate() - 1)
  if (date === todayISO(yesterday)) return 'Yesterday'
  const sameYear = yearOf(date) === yearOf(today)
  return localDate(date).toLocaleDateString(undefined, {
    weekday: 'short', day: 'numeric', month: 'short', ...(sameYear ? {} : { year: 'numeric' }),
  })
}

export function addDays(date: string, days: number): string {
  const moved = localDate(date)
  moved.setDate(moved.getDate() + days)
  return todayISO(moved)
}

/** Whole days from one date to another. Rounded, so a clock change in between doesn't matter. */
export const daysBetween = (from: string, to: string): number =>
  Math.round((localDate(to).getTime() - localDate(from).getTime()) / 86_400_000)

/** Monday is 0, Sunday is 6. */
export const weekdayOf = (date: string): number => (localDate(date).getDay() + 6) % 7

export const shortWeekday = (date: string): string => localDate(date).toLocaleDateString(undefined, { weekday: 'short' })

export const shortMonth = (index: number) =>
  new Date(2000, index, 1).toLocaleDateString(undefined, { month: 'short' })

export function shortDate(date: string, today = todayISO()): string {
  const sameYear = yearOf(date) === yearOf(today)
  return localDate(date).toLocaleDateString(undefined, {
    day: 'numeric', month: 'short', ...(sameYear ? {} : { year: 'numeric' }),
  })
}
