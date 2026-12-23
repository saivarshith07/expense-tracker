import { formatMoney } from '../../domain/money.ts'
import { wholeShares, type Insights } from '../../domain/insights.ts'
import type { Group } from '../../domain/types.ts'
import { groupColour } from '../../ui/groupColour.ts'

type Props = { groups: Insights['groups']; total: number; currency: string; allGroups: Group[] }

/** With this radius the ring is 100 units round, so a share is its own length. */
const RADIUS = 15.9155
/** A sliver of the card's colour between slices, so two never touch. */
const GAP = 0.7

/** A part too small for a whole point still isn't nothing. */
const percent = (points: number) => (points === 0 ? '<1%' : `${points}%`)

/** How the total splits between groups. The list beside the ring carries every figure, so nothing depends on colour. */
export function GroupDonut({ groups, total, currency, allGroups }: Props) {
  let before = 0
  const slices = groups.map(({ group, cents }) => {
    const share = total ? cents / total : 0
    const slice = { group, share, offset: before }
    before += share * 100
    return slice
  })
  const points = wholeShares(groups.map((g) => g.cents))
  const summary = groups.map(({ group }, index) => `${group.name} ${percent(points[index]!)}`).join(', ')

  return (
    <div className="donut">
      <div className="ring">
        <svg viewBox="0 0 42 42" role="img" aria-label={`Split by group: ${summary}`}>
          {slices.map(({ group, share, offset }) => (
            <circle key={group.id} cx="21" cy="21" r={RADIUS} fill="none" strokeWidth="6" style={groupColour(allGroups, group.id)}
              // A lone slice is a full ring, with no gap to cut into it.
              strokeDasharray={`${Math.max(share * 100 - (slices.length > 1 ? GAP : 0), 0.4)} 100`}
              strokeDashoffset={25 - offset} />
          ))}
        </svg>
        <p><small>Total</small><strong>{formatMoney(total, currency)}</strong></p>
      </div>
      <ul className="legend">
        {groups.map(({ group, cents, count }, index) => (
          <li key={group.id} style={groupColour(allGroups, group.id)}>
            <span className="grow dot">{group.name}<small>{count === 1 ? '1 expense' : `${count} expenses`}</small></span>
            <span className="share">{percent(points[index]!)}</span>
            <span className="money">{formatMoney(cents, currency)}</span>
          </li>
        ))}
      </ul>
    </div>
  )
}
