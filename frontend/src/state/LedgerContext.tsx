import { createContext, use, useEffect, useMemo, useReducer, useRef, useState, type ReactNode } from 'react'
import type { Store } from '../data/store.ts'
import type { Category, Expense, Group, Ledger } from '../domain/types.ts'
import { ledgerReducer, type LedgerChange } from './ledgerReducer.ts'

export type LedgerActions = {
  addExpense(expense: Expense): Promise<void>
  updateExpense(expense: Expense): Promise<void>
  deleteExpense(id: string): Promise<void>
  addCategory(input: Pick<Category, 'name' | 'groupId'>): Promise<Category>
  updateCategory(id: string, change: Partial<Omit<Category, 'id'>>): Promise<void>
  addGroup(input: Omit<Group, 'id'>): Promise<void>
  updateGroup(id: string, change: Partial<Omit<Group, 'id'>>): Promise<void>
  deleteGroup(id: string): Promise<void>
  setCurrency(currency: string): Promise<void>
}

type LedgerValue = { ledger: Ledger; currency: string; actions: LedgerActions }

const LedgerContext = createContext<LedgerValue | null>(null)

export function useLedger(): LedgerValue {
  const value = use(LedgerContext)
  if (!value) throw new Error('useLedger needs a LedgerProvider')
  return value
}

type Props = { store: Store; initial: Ledger; initialCurrency: string; children: ReactNode }

/** Holds the loaded ledger. Each action saves first, then updates the screen. */
export function LedgerProvider({ store, initial, initialCurrency, children }: Props) {
  const [ledger, dispatch] = useReducer(ledgerReducer, initial)
  const [currency, setCurrency] = useState(initialCurrency)
  const changes = useRef(0)

  const actions = useMemo<LedgerActions>(() => {
    async function save<T>(work: Promise<T>, toChange: (result: T) => LedgerChange): Promise<T> {
      changes.current++
      const result = await work
      changes.current++
      dispatch(toChange(result))
      return result
    }
    const expenseSaved = (expense: Expense): LedgerChange => ({ type: 'expense-saved', expense })
    const categorySaved = (category: Category): LedgerChange => ({ type: 'category-saved', category })
    const groupSaved = (group: Group): LedgerChange => ({ type: 'group-saved', group })

    return {
      async addExpense(e) { await save(store.addExpense(e), expenseSaved) },
      async updateExpense(e) { await save(store.updateExpense(e), expenseSaved) },
      async deleteExpense(id) { await save(store.deleteExpense(id), () => ({ type: 'expense-deleted', id })) },
      addCategory: (input) => save(store.addCategory(input), categorySaved),
      async updateCategory(id, change) { await save(store.updateCategory(id, change), categorySaved) },
      async addGroup(input) { await save(store.addGroup(input), groupSaved) },
      async updateGroup(id, change) { await save(store.updateGroup(id, change), groupSaved) },
      async deleteGroup(id) { await save(store.deleteGroup(id), () => ({ type: 'group-deleted', id })) },
      async setCurrency(next) { await store.setCurrency(next); setCurrency(next) },
    }
  }, [store])

  // Someone may have added an expense on another device since this was last in view.
  useEffect(() => {
    let stopped = false
    async function refresh() {
      if (document.visibilityState !== 'visible') return
      const before = changes.current
      try {
        const fresh = await store.loadLedger()
        // A save that overlapped may be missing from this copy, so skip it.
        if (!stopped && before === changes.current) dispatch({ type: 'replaced', ledger: fresh })
      } catch (error) {
        console.warn('Refresh failed; showing what was loaded before.', error)
      }
    }
    document.addEventListener('visibilitychange', refresh)
    return () => { stopped = true; document.removeEventListener('visibilitychange', refresh) }
  }, [store])

  const value = useMemo(() => ({ ledger, currency, actions }), [ledger, currency, actions])
  return <LedgerContext value={value}>{children}</LedgerContext>
}
