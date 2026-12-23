import { Fragment } from 'react'
import { Link } from 'react-router'
import { dayLabel } from '../../domain/dates.ts'
import { formatMoney } from '../../domain/money.ts'
import type { Expense } from '../../domain/types.ts'
import { useLedger } from '../../state/LedgerContext.tsx'
import { CategoryIcon } from '../../ui/CategoryIcon.tsx'
import { groupColour } from '../../ui/groupColour.ts'
import { Icon } from '../../ui/Icon.tsx'
import { ErrorNote } from '../../ui/Message.tsx'
import { useDeleteExpense } from '../expenses/useDeleteExpense.ts'

/**
 * Purchases under a heading for each day, with the day's total. Each opens for
 * editing or deletes in place. Expects the newest date first.
 */
export function PurchaseList({ expenses }: { expenses: Expense[] }) {
  const { ledger, currency } = useLedger()
  const { remove, pending, error } = useDeleteExpense()
  const categories = new Map(ledger.categories.map((c) => [c.id, c]))
  const groups = new Map(ledger.groups.map((g) => [g.id, g.name]))
  const dayTotals = new Map<string, number>()
  for (const e of expenses) dayTotals.set(e.date, (dayTotals.get(e.date) ?? 0) + e.cents)

  return (
    <>
      <ErrorNote>{error}</ErrorNote>
      <ul className="rows" aria-label="Purchases">
        {expenses.map((e, index) => {
          const category = categories.get(e.categoryId)
          const name = e.name ?? category?.name ?? ''
          // The second line says where it belongs: the category, or the group when the category is already the title.
          const belongs = e.name ? category?.name : groups.get(category?.groupId ?? '')
          const details = [belongs, e.description].filter(Boolean).join(' · ')
          return (
            <Fragment key={e.id}>
              {e.date !== expenses[index - 1]?.date && (
                <li className="day">
                  <h3>{dayLabel(e.date)}</h3>
                  <span className="money">{formatMoney(dayTotals.get(e.date) ?? 0, currency)}</span>
                </li>
              )}
              <li style={groupColour(ledger.groups, category?.groupId ?? '')}>
                <div className="row purchase">
                  <Link className="open" to={`/expense/${e.id}`}>
                    <span className="tile"><CategoryIcon name={category?.name ?? ''} /></span>
                    <span className="grow">{name}<small>{details}</small></span>
                    <span className="money">{formatMoney(e.cents, currency)}</span>
                    <span className="edit-hint"><Icon name="edit" /></span>
                  </Link>
                  <button type="button" className="icon-button danger" aria-label={`Delete ${name}`} disabled={pending}
                    onClick={() => remove(e)}>
                    <Icon name="trash" />
                  </button>
                </div>
              </li>
            </Fragment>
          )
        })}
      </ul>
    </>
  )
}
