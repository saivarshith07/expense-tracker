import type { CSSProperties } from 'react'
import { Link, useParams } from 'react-router'
import { isMonth, isValidPeriod, monthOf, shortMonth, todayISO, yearOf } from '../../domain/dates.ts'
import { formatMoney } from '../../domain/money.ts'
import { monthTotals, summarise, yearAverage } from '../../domain/summary.ts'
import type { Period } from '../../domain/types.ts'
import { useLedger } from '../../state/LedgerContext.tsx'
import { EmptyState } from '../../ui/Message.tsx'
import { PeriodStepper } from '../../ui/PeriodStepper.tsx'
import { GroupBars } from './GroupBars.tsx'

export function YearScreen() {
  const { ledger, currency } = useLedger()
  const { period } = useParams()
  const today = todayISO()
  const current = yearOf(today)
  const year = isValidPeriod(period) && !isMonth(period) ? period : current
  const summary = summarise(ledger, year)
  return (
    <>
      <PeriodStepper period={year} current={current} linkTo={(p) => `/year/${p}`} />
      {summary.count === 0 ? (
        <EmptyState title={`Nothing in ${year}`}>
          <Link className="button primary" to="/add">Add an expense</Link>
        </EmptyState>
      ) : (
        <div className="report">
          <div className="hero">
            <p>Total spent</p>
            <strong className="big">{formatMoney(summary.cents, currency)}</strong>
            <p className="regular">
              <span className="grow">Average a month</span>
              <strong>{formatMoney(yearAverage(ledger.expenses, year, today), currency)}</strong>
            </p>
          </div>
          <GroupBars summary={summary} period={year} />
          <Months year={year} current={monthOf(today)} />
        </div>
      )}
    </>
  )
}

function Months({ year, current }: { year: Period; current: Period }) {
  const { ledger, currency } = useLedger()
  const totals = monthTotals(ledger.expenses, year)
  const largest = Math.max(...totals)
  return (
    <section className="wide" aria-label="Months">
      <h2>Month by month</h2>
      <ol className="card months">
        {totals.map((cents, index) => {
          const month = `${year}-${String(index + 1).padStart(2, '0')}`
          const content = (
            <>
              <span>{shortMonth(index)}</span>
              <span className="bar" style={{ '--share': cents / largest } as CSSProperties} />
              <span className="money">{cents ? formatMoney(cents, currency) : '–'}</span>
            </>
          )
          return (
            <li key={month} className={cents ? undefined : 'unused'}>
              {month > current ? <span>{content}</span> : <Link to={`/month/${month}`}>{content}</Link>}
            </li>
          )
        })}
      </ol>
    </section>
  )
}
