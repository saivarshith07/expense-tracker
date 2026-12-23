import { useState, type CSSProperties, type ReactNode } from 'react'
import { Link } from 'react-router'
import { formatMoney } from '../../domain/money.ts'

export type Ranked = { key: string; name: string; cents: number; count: number; icon?: ReactNode; style?: CSSProperties }

/** How many show before "Show all". */
const FIRST = 6

const times = (count: number) => (count === 1 ? 'once' : `${count} times`)

/**
 * Rows ranked against the largest, each with how often and how much. One colour,
 * because the bars compare sizes and the names say which is which. Each row
 * opens a search for it.
 */
export function RankedList({ rows, currency, label }: { rows: Ranked[]; currency: string; label: string }) {
  const [all, setAll] = useState(false)
  const largest = Math.max(...rows.map((r) => r.cents))
  const shown = all ? rows : rows.slice(0, FIRST)
  return (
    <div className="card">
      <ul className="ranked" aria-label={label}>
        {shown.map((row) => (
          <li key={row.key} style={row.style}>
            <Link className="row" to={`/search?q=${encodeURIComponent(row.name)}`}>
              {row.icon}
              <span className="grow">
                {row.name}
                <small>{times(row.count)}{row.count > 1 && ` · about ${formatMoney(Math.round(row.cents / row.count / 100) * 100, currency)} each`}</small>
                <span className="meter" style={{ '--share': largest ? row.cents / largest : 0 } as CSSProperties} />
              </span>
              <span className="money">{formatMoney(row.cents, currency)}</span>
            </Link>
          </li>
        ))}
      </ul>
      {rows.length > FIRST && !all && (
        <button type="button" className="row add-row" onClick={() => setAll(true)}>Show all {rows.length}</button>
      )}
    </div>
  )
}
