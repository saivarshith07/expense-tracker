import { useSearchParams } from 'react-router'
import { formatMoney } from '../../domain/money.ts'
import { searchExpenses } from '../../domain/search.ts'
import { newestFirst } from '../../domain/summary.ts'
import { useLedger } from '../../state/LedgerContext.tsx'
import { Icon } from '../../ui/Icon.tsx'
import { PurchaseList } from '../reports/PurchaseList.tsx'

/** Finds expenses from any month, and says how many there are and what they add up to. */
export function SearchScreen() {
  const { ledger, currency } = useLedger()
  // Kept in the address, so coming back from an expense returns to the same results.
  const [params, setParams] = useSearchParams()
  const query = params.get('q') ?? ''
  const wanted = query.trim()
  const found = newestFirst(searchExpenses(ledger, wanted))
  const total = found.reduce((sum, e) => sum + e.cents, 0)

  return (
    <div className="page">
      <h1>Search</h1>
      <label className="search">
        <Icon name="search" />
        <input type="search" aria-label="Search your expenses" placeholder="Name, category, note or amount"
          autoFocus autoComplete="off" value={query}
          onChange={(e) => setParams(e.target.value ? { q: e.target.value } : {}, { replace: true })} />
      </label>
      <p className={wanted && found.length > 0 ? 'found' : 'muted'} role="status">
        {!wanted && 'Looks through every expense you’ve added, not only this month.'}
        {wanted && found.length === 0 && `Nothing matches “${wanted}”.`}
        {found.length > 0 && (
          <>
            <span>{found.length === 1 ? '1 expense' : `${found.length} expenses`}</span>
            <span className="money">{formatMoney(total, currency)}</span>
          </>
        )}
      </p>
      {found.length > 0 && <PurchaseList expenses={found} />}
    </div>
  )
}
