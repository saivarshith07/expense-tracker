import type { CSSProperties } from 'react'
import { Link } from 'react-router'
import { formatMoney } from '../../domain/money.ts'
import type { Summary } from '../../domain/summary.ts'
import type { Period } from '../../domain/types.ts'
import { useLedger } from '../../state/LedgerContext.tsx'
import { groupColour } from '../../ui/groupColour.ts'
import { Icon } from '../../ui/Icon.tsx'

/** How the total splits between groups. Each group opens its own page. */
export function GroupBars({ summary, period }: { summary: Summary; period: Period }) {
  const { ledger, currency } = useLedger()
  const share = (cents: number) => (summary.cents ? cents / summary.cents : 0)
  return (
    <div className="card split">
      <div className="stack" aria-hidden="true">
        {summary.groups.filter((g) => g.cents > 0).map(({ group, cents }) => (
          <span key={group.id} style={{ ...groupColour(ledger.groups, group.id), flexGrow: share(cents) } as CSSProperties} />
        ))}
      </div>
      <ul>
        {summary.groups.map(({ group, cents, count }) => (
          <li key={group.id} style={groupColour(ledger.groups, group.id)}>
            <Link className="row" to={`/group/${group.id}/${period}`}>
              <span className="grow dot">
                {group.name}
                <small>{count === 1 ? '1 purchase' : `${count} purchases`} · {Math.round(share(cents) * 100)}%</small>
              </span>
              <span className="money">{formatMoney(cents, currency)}</span>
              <Icon name="right" />
            </Link>
          </li>
        ))}
      </ul>
    </div>
  )
}
