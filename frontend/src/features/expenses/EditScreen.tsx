import { useState } from 'react'
import { Link, useLocation, useNavigate, useParams } from 'react-router'
import type { Expense } from '../../domain/types.ts'
import { useLedger } from '../../state/LedgerContext.tsx'
import { useSubmit } from '../../state/useSubmit.ts'
import { ConfirmButton } from '../../ui/ConfirmButton.tsx'
import { EmptyState, ErrorNote } from '../../ui/Message.tsx'
import { ExpenseForm } from './ExpenseForm.tsx'
import { draftFrom } from './expenseDraft.ts'

export function EditScreen() {
  const { id } = useParams()
  const { ledger } = useLedger()
  const expense = ledger.expenses.find((e) => e.id === id)
  if (!expense)
    return <EmptyState title="This expense no longer exists"><Link to="/">Go to this month</Link></EmptyState>
  return <EditExpense key={expense.id} expense={expense} />
}

function EditExpense({ expense }: { expense: Expense }) {
  const { actions } = useLedger()
  const { submit, pending, error } = useSubmit()
  const [initial] = useState(() => draftFrom(expense))
  const navigate = useNavigate()
  // "default" means the page was opened directly, so there is nothing to go back to.
  const openedDirectly = useLocation().key === 'default'
  const leave = () => (openedDirectly ? navigate('/') : navigate(-1))

  async function remove() {
    if (await submit(() => actions.deleteExpense(expense.id))) leave()
  }
  return (
    <>
      {/* Delete sits by the title, so it is in view without scrolling past the form. */}
      <div className="page-head">
        <h1 className="grow">Edit expense</h1>
        <ConfirmButton label="Delete expense" icon="trash" question="Delete this expense? This can’t be undone."
          confirm="Delete" pending={pending} onConfirm={remove} />
      </div>
      <ErrorNote>{error}</ErrorNote>
      <section className="card entry">
        <ExpenseForm initial={initial} saveLabel="Save expense" onSave={actions.updateExpense} onSaved={leave} />
      </section>
    </>
  )
}
