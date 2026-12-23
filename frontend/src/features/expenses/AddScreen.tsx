import { useState } from 'react'
import { formatMoney } from '../../domain/money.ts'
import type { Expense } from '../../domain/types.ts'
import { useLedger } from '../../state/LedgerContext.tsx'
import { ExpenseForm } from './ExpenseForm.tsx'
import { newDraft } from './expenseDraft.ts'

export function AddScreen() {
  const { ledger, currency, actions } = useLedger()
  const [draft, setDraft] = useState(newDraft)
  const [saved, setSaved] = useState<Expense | null>(null)
  const category = saved && ledger.categories.find((c) => c.id === saved.categoryId)
  return (
    <>
      <h1>Add expense</h1>
      <p className="saved" role="status">
        {saved && `Saved ${formatMoney(saved.cents, currency)} for ${saved.name ?? category?.name}.`}
      </p>
      {/* A new draft has a new id, so the key gives a clean form for the next expense. */}
      <ExpenseForm key={draft.id} initial={draft} onSave={actions.addExpense}
        onSaved={(expense) => { setSaved(expense); setDraft(newDraft()); window.scrollTo(0, 0) }} />
    </>
  )
}
