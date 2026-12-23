import { Link, useParams } from 'react-router'
import { isInPeriod, isMonth, isValidPeriod, monthName, monthOf, periodLabel, shiftPeriod, todayISO } from '../../domain/dates.ts'
import { formatMoney } from '../../domain/money.ts'
import { compareWithLastMonth, newestFirst, summarise } from '../../domain/summary.ts'
import type { Period } from '../../domain/types.ts'
import { useLedger } from '../../state/LedgerContext.tsx'
import { EmptyState } from '../../ui/Message.tsx'
import { PeriodStepper } from '../../ui/PeriodStepper.tsx'
import { GroupBars } from './GroupBars.tsx'
import { PurchaseList } from './PurchaseList.tsx'

const LATEST = 5

export function MonthScreen() {
  const { ledger, currency } = useLedger()
  const { period } = useParams()
  const today = todayISO()
  const current = monthOf(today)
  const month = isValidPeriod(period) && isMonth(period) ? period : current
  const summary = summarise(ledger, month)
  const latest = newestFirst(ledger.expenses.filter((e) => isInPeriod(e.date, month))).slice(0, LATEST)
  return (
    <>
      <PeriodStepper period={month} current={current} linkTo={(p) => `/month/${p}`} />
      {summary.count === 0 ? (
        <EmptyState title={`Nothing in ${periodLabel(month)}`}>
          <Link className="button primary" to="/add">Add an expense</Link>
        </EmptyState>
      ) : (
        <div className="report">
          <div className="hero">
            <p>Total spent</p>
            <strong className="big">{formatMoney(summary.cents, currency)}</strong>
            <Comparison month={month} today={today} />
            {summary.regularCents !== null && (
              <p className="regular">
                <span className="grow">Without {nowAndThenNames(summary.groups.map((g) => g.group))}</span>
                <strong>{formatMoney(summary.regularCents, currency)}</strong>
              </p>
            )}
          </div>
          <GroupBars summary={summary} period={month} />
          <section className="wide" aria-label="Latest">
            <h2>Latest</h2>
            <PurchaseList expenses={latest} />
          </section>
        </div>
      )}
    </>
  )
}

const nowAndThenNames = (groups: { name: string; nowAndThen: boolean }[]) =>
  groups.filter((g) => g.nowAndThen).map((g) => g.name).join(', ')

function Comparison({ month, today }: { month: Period; today: string }) {
  const { ledger, currency } = useLedger()
  const difference = compareWithLastMonth(ledger.expenses, month, today)
  if (difference === null) return null
  const before = monthName(shiftPeriod(month, -1), today)
  const against = month === monthOf(today) ? `the same days of ${before}` : before
  if (difference === 0) return <p>Same as {against}</p>
  return <p>{formatMoney(Math.abs(difference), currency)} {difference > 0 ? 'more' : 'less'} than {against}</p>
}
