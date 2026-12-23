import { Link } from 'react-router'
import { shortDate } from '../../domain/dates.ts'
import { formatMoney } from '../../domain/money.ts'
import type { Expense } from '../../domain/types.ts'
import { useLedger } from '../../state/LedgerContext.tsx'
import { useSubmit } from '../../state/useSubmit.ts'
import { CategoryIcon } from '../../ui/CategoryIcon.tsx'
import { ConfirmButton } from '../../ui/ConfirmButton.tsx'
import { groupColour } from '../../ui/groupColour.ts'
import { Icon } from '../../ui/Icon.tsx'
import { ErrorNote } from '../../ui/Message.tsx'

/** Each purchase with its date, where it belongs and its description. Opens for editing, or deletes in place. */
export function PurchaseList({ expenses }: { expenses: Expense[] }) {
  const { ledger, currency, actions } = useLedger()
  const { submit, pending, error } = useSubmit()
  const categories = new Map(ledger.categories.map((c) => [c.id, c]))
  const groups = new Map(ledger.groups.map((g) => [g.id, g.name]))
  return (
    <>
      <ErrorNote>{error}</ErrorNote>
      <ul className="rows" aria-label="Purchases">
        {expenses.map((e) => {
          const category = categories.get(e.categoryId)
          const name = e.name ?? category?.name ?? ''
          // The second line says where it belongs: the category, or the group when the category is already the title.
          const belongs = e.name ? category?.name : groups.get(category?.groupId ?? '')
          const details = [shortDate(e.date), belongs, e.description].filter(Boolean).join(' · ')
          return (
            <li key={e.id} style={groupColour(ledger.groups, category?.groupId ?? '')}>
              <div className="row purchase">
                <Link className="open" to={`/expense/${e.id}`}>
                  <span className="tile"><CategoryIcon name={category?.name ?? ''} /></span>
                  <span className="grow">{name}<small>{details}</small></span>
                  <span className="money">{formatMoney(e.cents, currency)}</span>
                  <span className="edit-hint"><Icon name="edit" /></span>
                </Link>
                <ConfirmButton iconOnly icon="trash" label={`Delete ${name}`} confirm="Delete" pending={pending}
                  question={`Delete ${name}, ${formatMoney(e.cents, currency)}? This can’t be undone.`}
                  onConfirm={() => submit(() => actions.deleteExpense(e.id))} />
              </div>
            </li>
          )
        })}
      </ul>
    </>
  )
}
