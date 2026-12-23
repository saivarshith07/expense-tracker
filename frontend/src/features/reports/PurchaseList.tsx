import { Link } from 'react-router'
import { shortDate } from '../../domain/dates.ts'
import { formatMoney } from '../../domain/money.ts'
import type { Expense } from '../../domain/types.ts'
import { useLedger } from '../../state/LedgerContext.tsx'
import { CategoryIcon } from '../../ui/CategoryIcon.tsx'
import { groupColour } from '../../ui/groupColour.ts'

/** Each purchase with its date, category and description. Opens for editing. */
export function PurchaseList({ expenses }: { expenses: Expense[] }) {
  const { ledger, currency } = useLedger()
  const categories = new Map(ledger.categories.map((c) => [c.id, c]))
  return (
    <ul className="rows" aria-label="Purchases">
      {expenses.map((e) => {
        const category = categories.get(e.categoryId)
        const name = e.name ?? category?.name ?? ''
        const details = [shortDate(e.date), e.name && category?.name, e.description].filter(Boolean).join(' · ')
        return (
          <li key={e.id} style={groupColour(ledger.groups, category?.groupId ?? '')}>
            <Link className="row" to={`/expense/${e.id}`}>
              <span className="tile"><CategoryIcon name={category?.name ?? ''} /></span>
              <span className="grow">{name}<small>{details}</small></span>
              <span className="money">{formatMoney(e.cents, currency)}</span>
            </Link>
          </li>
        )
      })}
    </ul>
  )
}
