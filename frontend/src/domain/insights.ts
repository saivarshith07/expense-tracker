import {
  addDays, dayLabel, dayOf, daysBetween, monthOf, periodLabel, shiftPeriod, shortDate, shortMonth, shortWeekday,
  weekdayOf, yearOf,
} from './dates.ts'
import { monthTotals, newestFirst, sortedGroups } from './summary.ts'
import type { Category, Expense, Group, Ledger } from './types.ts'

export type InsightView = 'week' | 'month' | 'year'
/** Both ends are included. */
export type Range = { view: InsightView; start: string; end: string }

/** The week (Monday to Sunday), month or year that holds a date. */
export function rangeFor(view: InsightView, at: string): Range {
  if (view === 'week') {
    const start = addDays(at, -weekdayOf(at))
    return { view, start, end: addDays(start, 6) }
  }
  if (view === 'month') {
    const month = monthOf(at)
    return { view, start: `${month}-01`, end: addDays(`${shiftPeriod(month, 1)}-01`, -1) }
  }
  return { view, start: `${yearOf(at)}-01-01`, end: `${yearOf(at)}-12-31` }
}

export function shiftRange(range: Range, by: number): Range {
  if (range.view === 'week') return rangeFor('week', addDays(range.start, 7 * by))
  if (range.view === 'month') return rangeFor('month', `${shiftPeriod(monthOf(range.start), by)}-01`)
  return rangeFor('year', `${shiftPeriod(yearOf(range.start), by)}-01-01`)
}

export function rangeLabel(range: Range, today: string): string {
  if (range.view === 'month') return periodLabel(monthOf(range.start))
  if (range.view === 'year') return yearOf(range.start)
  if (today >= range.start && today <= range.end) return 'This week'
  if (addDays(today, -7) >= range.start && addDays(today, -7) <= range.end) return 'Last week'
  return `${shortDate(range.start, today)} – ${shortDate(range.end, today)}`
}

const within = (range: Pick<Range, 'start' | 'end'>) => (e: Expense) => e.date >= range.start && e.date <= range.end
const sum = (expenses: Expense[]) => expenses.reduce((total, e) => total + e.cents, 0)

/** One bar of the spending chart: a day, or a month in the year view. */
export type Bucket = { key: string; label: string; name: string; cents: number }

export function bucketsFor(expenses: Expense[], range: Range, today: string): Bucket[] {
  if (range.view === 'year') {
    const year = yearOf(range.start)
    return monthTotals(expenses, year).map((cents, index) => {
      const key = `${year}-${String(index + 1).padStart(2, '0')}`
      return { key, label: shortMonth(index), name: periodLabel(key), cents }
    })
  }
  const totals = new Map<string, number>()
  for (const e of expenses.filter(within(range))) totals.set(e.date, (totals.get(e.date) ?? 0) + e.cents)
  return Array.from({ length: daysBetween(range.start, range.end) + 1 }, (_, index) => {
    const date = addDays(range.start, index)
    const label = range.view === 'week' ? shortWeekday(date) : String(dayOf(date))
    return { key: date, label, name: dayLabel(date, today), cents: totals.get(date) ?? 0 }
  })
}

/**
 * Whole percentages that add up to exactly 100, so a split never reads as 99% or 101%.
 * The leftover points go to the parts that lost most to rounding down.
 */
export function wholeShares(amounts: number[]): number[] {
  const total = amounts.reduce((sum, amount) => sum + amount, 0)
  if (total <= 0) return amounts.map(() => 0)
  const exact = amounts.map((amount) => (amount / total) * 100)
  const shares = exact.map(Math.floor)
  const byLoss = exact.map((value, index) => ({ index, lost: value - shares[index]! })).sort((a, b) => b.lost - a.lost)
  for (let left = 100 - shares.reduce((sum, share) => sum + share, 0), i = 0; left > 0; left--, i++) shares[byLoss[i]!.index]!++
  return shares
}

export type Counted<T> = T & { cents: number; count: number }
export type Insights = {
  total: number
  count: number
  /** What the period before had reached by the same day, or null if it had nothing. */
  previous: number | null
  /** True while the period is still running, so the comparison is with part of the one before. */
  partial: boolean
  dailyAverage: number
  biggest: Expense | null
  groups: Counted<{ group: Group }>[]
  categories: Counted<{ category: Category }>[]
  names: Counted<{ name: string }>[]
  buckets: Bucket[]
}

export function insightsFor(ledger: Ledger, range: Range, today: string): Insights {
  const expenses = newestFirst(ledger.expenses.filter(within(range)))
  const total = sum(expenses)
  const partial = today >= range.start && today < range.end
  const days = daysBetween(range.start, partial ? today : range.end) + 1
  const before = shiftRange(range, -1)
  const comparable = ledger.expenses.filter(within({
    start: before.start, end: partial ? addDays(before.start, days - 1) : before.end,
  })).filter(within(before))

  const tally = <K, T>(keyOf: (e: Expense) => K | undefined, make: (key: K, first: Expense) => T) => {
    const found = new Map<K, Counted<T>>()
    for (const e of expenses) {
      const key = keyOf(e)
      if (key === undefined) continue
      const entry = found.get(key) ?? { ...make(key, e), cents: 0, count: 0 }
      entry.cents += e.cents
      entry.count += 1
      found.set(key, entry)
    }
    return [...found.values()]
  }
  const categories = new Map(ledger.categories.map((c) => [c.id, c]))
  const byCategory = tally((e) => categories.get(e.categoryId), (category) => ({ category }))
  const groupOrder = sortedGroups(ledger.groups)
  const byGroup = tally((e) => categories.get(e.categoryId)?.groupId, (id) => ({ id }))

  return {
    total, count: expenses.length, partial,
    previous: comparable.length ? sum(comparable) : null,
    // A whole amount, because it is a guide and paise would only be noise.
    dailyAverage: Math.round(total / days / 100) * 100,
    biggest: expenses.reduce<Expense | null>((top, e) => (top && top.cents >= e.cents ? top : e), null),
    // In the groups' own order, so each keeps its colour and place whatever it adds up to.
    groups: groupOrder.flatMap((group) => {
      const found = byGroup.find((g) => g.id === group.id)
      return found ? [{ group, cents: found.cents, count: found.count }] : []
    }),
    categories: byCategory.sort((a, b) => b.cents - a.cents),
    // Counted whatever the capitals or spaces, and shown as last typed.
    names: tally((e) => e.name?.trim().toLowerCase() || undefined, (_key, first) => ({ name: first.name!.trim() }))
      .sort((a, b) => b.count - a.count || b.cents - a.cents),
    buckets: bucketsFor(ledger.expenses, range, today),
  }
}
