import { useState } from 'react'
import { Link } from 'react-router'
import { isInPeriod, monthName, monthOf, todayISO } from '../../domain/dates.ts'
import { formatMoney } from '../../domain/money.ts'
import { newestFirst } from '../../domain/summary.ts'
import type { Expense } from '../../domain/types.ts'
import { useLedger } from '../../state/LedgerContext.tsx'
import { Icon } from '../../ui/Icon.tsx'
import { PurchaseList } from '../reports/PurchaseList.tsx'
import { ExpenseForm } from './ExpenseForm.tsx'
import { newDraft } from './expenseDraft.ts'

/** The first page: add an expense, with this month's expenses right below. */
export function HomeScreen() {
  const { ledger, currency, actions } = useLedger()
  const [draft, setDraft] = useState(newDraft)
  const [saved, setSaved] = useState<Expense | null>(null)
  const today = todayISO()
  const month = monthOf(today)
  const expenses = newestFirst(ledger.expenses.filter((e) => isInPeriod(e.date, month)))
  const total = expenses.reduce((sum, e) => sum + e.cents, 0)
  const category = saved && ledger.categories.find((c) => c.id === saved.categoryId)
  return (
    <div className="home">
      <Link className="summary" to="/month">
        <span className="grow">{monthName(month, today)} so far</span>
        <strong>{formatMoney(total, currency)}</strong>
        <Icon name="right" />
      </Link>
      <section className="card entry" aria-labelledby="add-title">
        <h1 id="add-title" className="sr-only">Add expense</h1>
        <p className="saved" role="status">
          {saved && `Saved ${formatMoney(saved.cents, currency)} for ${saved.name ?? category?.name}.`}
        </p>
        {/* A new draft has a new id, so the key gives a clean form for the next expense. */}
        <ExpenseForm key={draft.id} initial={draft} saveLabel="Add expense" onSave={actions.addExpense}
          onSaved={(expense) => { setSaved(expense); setDraft(newDraft()) }} />
      </section>
      <section className="this-month" aria-labelledby="month-title">
        <h2 id="month-title">This month</h2>
        {expenses.length > 0
          ? <PurchaseList expenses={expenses} />
          : <p className="muted">Nothing yet. What you add shows up here.</p>}
      </section>
    </div>
  )
}
