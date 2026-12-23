import { Link } from 'react-router'
import { isMonth, periodLabel, shiftPeriod } from '../domain/dates.ts'
import type { Period } from '../domain/types.ts'
import { Icon } from './Icon.tsx'

type Props = { period: Period; current: Period; linkTo: (period: Period) => string; as?: 'h1' | 'h2' }

/** Previous and next, stopping at the current month or year. */
export function PeriodStepper({ period, current, linkTo, as: Heading = 'h1' }: Props) {
  const unit = isMonth(period) ? 'month' : 'year'
  return (
    <div className="stepper">
      <Link className="icon-button" to={linkTo(shiftPeriod(period, -1))} aria-label={`Previous ${unit}`}>
        <Icon name="left" />
      </Link>
      <Heading>{periodLabel(period)}</Heading>
      {period < current
        ? <Link className="icon-button" to={linkTo(shiftPeriod(period, 1))} aria-label={`Next ${unit}`}><Icon name="right" /></Link>
        : <span className="icon-button" />}
    </div>
  )
}
