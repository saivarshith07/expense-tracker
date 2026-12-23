import { useState } from 'react'
import { Link, useParams } from 'react-router'
import { isInPeriod, isMonth, isValidPeriod, monthOf, shortDate, todayISO, yearOf } from '../../domain/dates.ts'
import { formatMoney } from '../../domain/money.ts'
import { newestFirst, summarise, type CategorySummary } from '../../domain/summary.ts'
import { useLedger } from '../../state/LedgerContext.tsx'
import { EmptyState } from '../../ui/Message.tsx'
import { PeriodStepper } from '../../ui/PeriodStepper.tsx'
import { groupColour } from '../../ui/groupColour.ts'
import { PurchaseList } from './PurchaseList.tsx'

export function GroupScreen() {
  const { ledger, currency } = useLedger()
  const { id, period: asked } = useParams()
  const [chosen, setChosen] = useState<string | null>(null)
  const today = todayISO()
  const period = isValidPeriod(asked) ? asked : monthOf(today)
  const found = summarise(ledger, period).groups.find((g) => g.group.id === id)
  if (!found) return <EmptyState title="This group no longer exists"><Link to="/">Go to this month</Link></EmptyState>

  const { group, categories, cents, count } = found
  const linkTo = (p: string) => `/group/${group.id}/${p}`
  const year = yearOf(period)
  const thisMonth = monthOf(today)
  const month = isMonth(period) ? period : year === yearOf(today) ? thisMonth : `${year}-12`

  // Moving to a month without the chosen category shows everything again.
  const filter = categories.find((c) => c.category.id === chosen)?.category.id
  const shown = new Set(filter ? [filter] : categories.map((c) => c.category.id))
  const expenses = newestFirst(ledger.expenses.filter((e) => shown.has(e.categoryId) && isInPeriod(e.date, period)))
  const names = new Map(categories.map((c) => [c.category.id, c.category.name]))

  return (
    <div className="page" style={groupColour(ledger.groups, group.id)}>
      <h1 className="dot">{group.name}</h1>
      <nav className="switch" aria-label="Period">
        <Link to={linkTo(month)} aria-current={isMonth(period) ? 'true' : undefined}>Month</Link>
        <Link to={linkTo(year)} aria-current={isMonth(period) ? undefined : 'true'}>Year</Link>
      </nav>
      <PeriodStepper as="h2" period={period} current={isMonth(period) ? thisMonth : yearOf(today)} linkTo={linkTo} />
      {count === 0 ? (
        <EmptyState title="Nothing here yet"><Link className="button primary" to="/add">Add an expense</Link></EmptyState>
      ) : (
        <>
          <div className="hero tinted">
            <strong className="big">{formatMoney(cents, currency)}</strong>
            <p>{count === 1 ? '1 purchase' : `${count} purchases`}</p>
          </div>
          <ul className="rows" aria-label="Categories">
            {categories.map((c) => (
              <li key={c.category.id}>
                <CategoryTotal summary={c} currency={currency} chosen={c.category.id === filter}
                  onChoose={() => setChosen(c.category.id === filter ? null : c.category.id)} />
              </li>
            ))}
          </ul>
          <div className="row heading">
            <h2 className="grow">{filter ? names.get(filter) : 'All purchases'}</h2>
            {filter && <button type="button" className="quiet" onClick={() => setChosen(null)}>Show all</button>}
          </div>
          <PurchaseList expenses={expenses} />
        </>
      )}
    </div>
  )
}

type CategoryTotalProps = { summary: CategorySummary; currency: string; chosen: boolean; onChoose: () => void }

function CategoryTotal({ summary, currency, chosen, onChoose }: CategoryTotalProps) {
  const { category, cents, count, lastDate } = summary
  return (
    <button type="button" className="row" aria-pressed={chosen} onClick={onChoose}>
      <span className="grow">
        {category.name}
        <small>{count === 1 ? 'once' : `${count} times`}, last {shortDate(lastDate)}</small>
      </span>
      <span className="money">{formatMoney(cents, currency)}</span>
    </button>
  )
}
