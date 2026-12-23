import type { Category, Expense, Group, Ledger } from '../domain/types.ts'

export type LedgerChange =
  | { type: 'replaced'; ledger: Ledger }
  | { type: 'expense-saved'; expense: Expense }
  | { type: 'expense-deleted'; id: string }
  | { type: 'category-saved'; category: Category }
  | { type: 'group-saved'; group: Group }
  | { type: 'group-deleted'; id: string }

const put = <T extends { id: string }>(list: T[], item: T): T[] =>
  list.some((x) => x.id === item.id) ? list.map((x) => (x.id === item.id ? item : x)) : [...list, item]
const without = <T extends { id: string }>(list: T[], id: string): T[] => list.filter((x) => x.id !== id)

export function ledgerReducer(ledger: Ledger, change: LedgerChange): Ledger {
  switch (change.type) {
    case 'replaced': return change.ledger
    case 'expense-saved': return { ...ledger, expenses: put(ledger.expenses, change.expense) }
    case 'expense-deleted': return { ...ledger, expenses: without(ledger.expenses, change.id) }
    case 'category-saved': return { ...ledger, categories: put(ledger.categories, change.category) }
    case 'group-saved': return { ...ledger, groups: put(ledger.groups, change.group) }
    case 'group-deleted': return { ...ledger, groups: without(ledger.groups, change.id) }
  }
}
