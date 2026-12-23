import { useState, type CSSProperties } from 'react'
import { formatMoney } from '../../domain/money.ts'
import type { Bucket } from '../../domain/insights.ts'

type Props = { buckets: Bucket[]; currency: string; unit: string }

/** How many bars get a label under them before the labels would run into each other. */
const ROOM_FOR_LABELS = 12

/**
 * Spending over time as columns. Tapping or pointing at one reads out its day
 * and amount above the chart, which works on a phone where nothing can hover.
 */
export function ColumnChart({ buckets, currency, unit }: Props) {
  const largest = Math.max(...buckets.map((b) => b.cents))
  const [chosen, setChosen] = useState<string | null>(null)
  // Until one is picked, the readout shows the highest.
  const shown = buckets.find((b) => b.key === chosen) ?? buckets.find((b) => b.cents === largest)!
  const every = buckets.length > ROOM_FOR_LABELS ? 5 : 1

  return (
    <div className="column-chart">
      <p className="readout" aria-live="polite">
        <span>{shown.name}</span><strong className="money">{formatMoney(shown.cents, currency)}</strong>
      </p>
      <div className="plot" role="group" aria-label={`Spending by ${unit}`}>
        {buckets.map((bucket, index) => (
          <button key={bucket.key} type="button" aria-pressed={bucket.key === shown.key}
            aria-label={`${bucket.name}: ${formatMoney(bucket.cents, currency)}`}
            onClick={() => setChosen(bucket.key)} onPointerEnter={() => setChosen(bucket.key)} onFocus={() => setChosen(bucket.key)}>
            <span className="column" style={{ '--share': largest ? bucket.cents / largest : 0 } as CSSProperties} />
            <span className="tick">{index % every === 0 ? bucket.label : ''}</span>
          </button>
        ))}
      </div>
    </div>
  )
}
