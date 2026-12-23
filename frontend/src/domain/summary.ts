import { dayOf, isInPeriod, monthOf, shiftPeriod, yearOf } from './dates.ts'
import type { Category, Expense, Group, Ledger, Period } from './types.ts'

export type CategorySummary = { category: Category; cents: number; count: number; lastDate: string }
export type GroupSummary = { group: Group; cents: number; count: number; categories: CategorySummary[] }
export type Summary = {
  cents: number
  count: number
  /** The total without "now and then" groups, or null if no group is marked that way. */
  regularCents: number | null
  groups: GroupSummary[]
}

export const sortedGroups = (groups: Group[]): Group[] =>
  [...groups].sort((a, b) => a.position - b.position || a.name.localeCompare(b.name))

/** Where a new group goes: after the others. */
export const nextGroupPosition = (groups: Group[]): number => Math.max(-1, ...groups.map((g) => g.position)) + 1

const sum = (expenses: Expense[]) => expenses.reduce((total, e) => total + e.cents, 0)

/**
 * Latest date first. Expenses are kept in the order they were added, so within
 * one day the one added last comes first.
 */
export function newestFirst(expenses: Expense[]): Expense[] {
  return [...expenses].reverse().sort((a, b) => b.date.localeCompare(a.date))
}

/** Every group appears, even at zero. Categories appear only if used in the period. */
export function summarise(ledger: Ledger, period: Period): Summary {
  const byCategory = new Map<string, Expense[]>()
  for (const e of ledger.expenses) {
    const list = byCategory.get(e.categoryId)
    if (list) list.push(e)
    else byCategory.set(e.categoryId, [e])
  }

  const summariseCategory = (category: Category): CategorySummary[] => {
    const all = byCategory.get(category.id) ?? []
    const inPeriod = all.filter((e) => isInPeriod(e.date, period))
    if (inPeriod.length === 0) return []
    const lastDate = all.reduce((last, e) => (e.date > last ? e.date : last), '')
    return [{ category, cents: sum(inPeriod), count: inPeriod.length, lastDate }]
  }

  const groups = sortedGroups(ledger.groups).map((group): GroupSummary => {
      const categories = ledger.categories
        .filter((c) => c.groupId === group.id)
        .flatMap(summariseCategory)
        .sort((a, b) => b.cents - a.cents)
      return {
        group, categories,
        cents: categories.reduce((total, c) => total + c.cents, 0),
        count: categories.reduce((total, c) => total + c.count, 0),
      }
    })

  const cents = groups.reduce((total, g) => total + g.cents, 0)
  const nowAndThen = groups.filter((g) => g.group.nowAndThen)
  return {
    cents, groups,
    count: groups.reduce((total, g) => total + g.count, 0),
    regularCents: nowAndThen.length ? cents - nowAndThen.reduce((t, g) => t + g.cents, 0) : null,
  }
}

/**
 * How much more (or less) than the month before. The current month is compared
 * with the same days of last month. Null when last month has nothing to compare.
 */
export function compareWithLastMonth(expenses: Expense[], month: Period, today: string): number | null {
  const previous = expenses.filter((e) => isInPeriod(e.date, shiftPeriod(month, -1)))
  if (previous.length === 0) return null
  const lastDay = month === monthOf(today) ? dayOf(today) : 31
  const comparable = previous.filter((e) => dayOf(e.date) <= lastDay)
  return sum(expenses.filter((e) => isInPeriod(e.date, month))) - sum(comparable)
}

/** Twelve totals, January first. */
export function monthTotals(expenses: Expense[], year: Period): number[] {
  const totals = Array<number>(12).fill(0)
  for (const e of expenses)
    if (isInPeriod(e.date, year)) totals[Number(e.date.slice(5, 7)) - 1]! += e.cents
  return totals
}

/**
 * Counts from the first month used that year up to now, so early months don't
 * drag it down. Rounded to a whole amount, since it is only a guide.
 */
export function yearAverage(expenses: Expense[], year: Period, today: string): number {
  const inYear = expenses.filter((e) => isInPeriod(e.date, year))
  if (inYear.length === 0) return 0
  const months = inYear.map((e) => Number(e.date.slice(5, 7)))
  const until = year === yearOf(today) ? Number(today.slice(5, 7)) : 12
  const span = Math.max(until, ...months) - Math.min(...months) + 1
  return Math.round(sum(inYear) / span / 100) * 100
}

/** Names typed before, the latest first, each once whatever its capitals. For suggesting while typing. */
export function pastNames(expenses: Expense[], limit = 50): string[] {
  const seen = new Set<string>()
  const names: string[] = []
  for (const { name } of newestFirst(expenses)) {
    const key = name?.trim().toLowerCase()
    if (!name || !key || seen.has(key)) continue
    seen.add(key)
    names.push(name.trim())
    if (names.length === limit) break
  }
  return names
}

/** The last few different categories used, newest first, skipping hidden ones. */
export function recentCategories(ledger: Ledger, limit = 3): Category[] {
  const visible = new Map(ledger.categories.filter((c) => !c.hidden).map((c) => [c.id, c]))
  const ids = new Set(newestFirst(ledger.expenses).map((e) => e.categoryId))
  return [...ids].flatMap((id) => visible.get(id) ?? []).slice(0, limit)
}
