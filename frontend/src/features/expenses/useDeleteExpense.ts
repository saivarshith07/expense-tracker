import { formatMoney } from '../../domain/money.ts'
import type { Expense } from '../../domain/types.ts'
import { useLedger } from '../../state/LedgerContext.tsx'
import { useSubmit } from '../../state/useSubmit.ts'
import { useUndo } from '../../state/UndoContext.tsx'

/**
 * Deletes at once and offers to bring the expense back. That is quicker than
 * asking first, and safer, because a question soon gets tapped through unread.
 */
export function useDeleteExpense() {
  const { ledger, currency, actions } = useLedger()
  const { offerUndo } = useUndo()
  const { submit, pending, error } = useSubmit()

  /** Resolves to true if it was deleted. */
  async function remove(expense: Expense): Promise<boolean> {
    if (!(await submit(() => actions.deleteExpense(expense.id)))) return false
    const name = expense.name ?? ledger.categories.find((c) => c.id === expense.categoryId)?.name ?? 'expense'
    // Saving it again under the same id puts it back exactly as it was.
    offerUndo(`Deleted ${name}, ${formatMoney(expense.cents, currency)}`, () => actions.addExpense(expense))
    return true
  }
  return { remove, pending, error }
}
