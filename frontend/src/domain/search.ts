import { parseAmount } from './money.ts'
import type { Expense, Ledger } from './types.ts'

/**
 * Expenses that match every word typed. A word matches if it appears in the
 * name, category, group or description, or if it is the amount: exactly, or as
 * the whole amount without its decimals, so "1250" finds 1,250.50.
 */
export function searchExpenses(ledger: Ledger, query: string): Expense[] {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean)
  if (words.length === 0) return []
  const categories = new Map(ledger.categories.map((c) => [c.id, c]))
  const groups = new Map(ledger.groups.map((g) => [g.id, g.name]))

  return ledger.expenses.filter((e) => {
    const category = categories.get(e.categoryId)
    const text = [e.name, category?.name, groups.get(category?.groupId ?? ''), e.description]
      .filter(Boolean).join(' ').toLowerCase()
    return words.every((word) => {
      if (text.includes(word)) return true
      const typed = parseAmount(word)
      return typed !== null && (typed === e.cents || (typed % 100 === 0 && e.cents - (e.cents % 100) === typed))
    })
  })
}
