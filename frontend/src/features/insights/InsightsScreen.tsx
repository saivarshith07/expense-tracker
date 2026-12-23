import { Link, useParams } from 'react-router'
import { insightsFor, rangeFor, rangeLabel, shiftRange, type InsightView, type Insights, type Range } from '../../domain/insights.ts'
import { todayISO } from '../../domain/dates.ts'
import { formatMoney } from '../../domain/money.ts'
import { useLedger } from '../../state/LedgerContext.tsx'
import { CategoryIcon } from '../../ui/CategoryIcon.tsx'
import { groupColour } from '../../ui/groupColour.ts'
import { Icon } from '../../ui/Icon.tsx'
import { EmptyState } from '../../ui/Message.tsx'
import { ColumnChart } from './ColumnChart.tsx'
import { GroupDonut } from './GroupDonut.tsx'
import { RankedList } from './RankedList.tsx'

const VIEWS: { view: InsightView; label: string; bars: string; unit: string }[] = [
  { view: 'week', label: 'Week', bars: 'Day by day', unit: 'day' },
  { view: 'month', label: 'Month', bars: 'Day by day', unit: 'day' },
  { view: 'year', label: 'Year', bars: 'Month by month', unit: 'month' },
]
const isDate = (text: string | undefined): text is string => !!text && /^\d{4}-\d{2}-\d{2}$/.test(text) && !Number.isNaN(Date.parse(text))

/** What the spending looks like over a week, a month or a year. */
export function InsightsScreen() {
  const { ledger, currency } = useLedger()
  const params = useParams()
  const today = todayISO()
  const chosen = VIEWS.find((v) => v.view === params.view) ?? VIEWS[1]!
  // A date in the future has nothing to show, so it falls back to now.
  const range = rangeFor(chosen.view, isDate(params.at) && params.at <= today ? params.at : today)
  const linkTo = (r: Range) => `/insights/${r.view}/${r.start}`
  const next = shiftRange(range, 1)
  const insights = insightsFor(ledger, range, today)
  const label = rangeLabel(range, today)

  return (
    <div className="page insights">
      <h1>Insights</h1>
      <nav className="switch" aria-label="Period">
        {VIEWS.map(({ view, label: name }) => (
          <Link key={view} to={`/insights/${view}`} aria-current={view === chosen.view ? 'true' : undefined}>{name}</Link>
        ))}
      </nav>
      <div className="stepper">
        <Link className="icon-button" to={linkTo(shiftRange(range, -1))} aria-label={`Previous ${chosen.view}`}><Icon name="left" /></Link>
        <h2>{label}</h2>
        {next.start <= today
          ? <Link className="icon-button" to={linkTo(next)} aria-label={`Next ${chosen.view}`}><Icon name="right" /></Link>
          : <span className="icon-button" />}
      </div>
      {insights.count === 0 ? (
        <EmptyState title={`Nothing in ${label === 'This week' || label === 'Last week' ? label.toLowerCase() : label}`}>
          <Link className="button primary" to="/">Add an expense</Link>
        </EmptyState>
      ) : (
        <Figures insights={insights} view={chosen} currency={currency} />
      )}
    </div>
  )
}

type FiguresProps = { insights: Insights; view: (typeof VIEWS)[number]; currency: string }

function Figures({ insights, view, currency }: FiguresProps) {
  const { ledger } = useLedger()
  const { total, previous, partial, biggest } = insights
  const money = (cents: number) => formatMoney(cents, currency)
  const against = `${partial ? 'the same days of ' : ''}the ${view.view} before`
  const biggestName = biggest && (biggest.name ?? ledger.categories.find((c) => c.id === biggest.categoryId)?.name)

  return (
    <>
      <div className="hero">
        <p>Total spent</p>
        <strong className="big">{money(total)}</strong>
        {previous !== null && (
          <p>{previous === total ? `Same as ${against}` : `${money(Math.abs(total - previous))} ${total > previous ? 'more' : 'less'} than ${against}`}</p>
        )}
      </div>
      <dl className="tiles">
        <div><dt>A day, on average</dt><dd>{money(insights.dailyAverage)}</dd></div>
        <div><dt>Expenses</dt><dd>{insights.count}</dd></div>
        {biggest && <div><dt>Biggest</dt><dd>{money(biggest.cents)}<small>{biggestName}</small></dd></div>}
      </dl>
      <section className="wide" aria-labelledby="bars-title">
        <h2 id="bars-title">{view.bars}</h2>
        <div className="card padded"><ColumnChart buckets={insights.buckets} currency={currency} unit={view.unit} /></div>
      </section>
      <section className="wide" aria-labelledby="split-title">
        <h2 id="split-title">Where it went</h2>
        <div className="card padded">
          <GroupDonut groups={insights.groups} total={total} currency={currency} allGroups={ledger.groups} />
        </div>
      </section>
      <section className="wide" aria-labelledby="categories-title">
        <h2 id="categories-title">Top categories</h2>
        <RankedList label="Top categories" currency={currency} rows={insights.categories.map(({ category, cents, count }) => ({
          key: category.id, name: category.name, cents, count, style: groupColour(ledger.groups, category.groupId),
          icon: <span className="tile small"><CategoryIcon name={category.name} /></span>,
        }))} />
      </section>
      {insights.names.length > 0 && (
        <section className="wide" aria-labelledby="names-title">
          <h2 id="names-title">What you bought most</h2>
          <RankedList label="What you bought most" currency={currency}
            rows={insights.names.map(({ name, cents, count }) => ({ key: name.toLowerCase(), name, cents, count }))} />
        </section>
      )}
    </>
  )
}
