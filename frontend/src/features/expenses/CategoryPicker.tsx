import { useState } from 'react'
import { recentCategories, sortedGroups } from '../../domain/summary.ts'
import type { Category } from '../../domain/types.ts'
import { useLedger } from '../../state/LedgerContext.tsx'
import { groupColour } from '../../ui/groupColour.ts'
import { NewCategory } from '../categories/NewCategory.tsx'

type Props = { value: string | null; error?: string | undefined; onChange: (categoryId: string) => void }

export function CategoryPicker({ value, error, onChange }: Props) {
  const { ledger } = useLedger()
  const [adding, setAdding] = useState(false)
  // An old expense may use a removed category, which still has to show as chosen.
  const choices = ledger.categories.filter((c) => !c.hidden || c.id === value)
  const recent = recentCategories(ledger)

  const chip = (c: Category) => (
    <button key={c.id} type="button" className="chip" aria-pressed={c.id === value}
      style={groupColour(ledger.groups, c.groupId)} onClick={() => onChange(c.id)}>
      {c.name}
    </button>
  )
  return (
    <fieldset className="picker" aria-describedby={error && 'category-error'}>
      <legend>Category</legend>
      {error && <p className="error" id="category-error">{error}</p>}
      {recent.length > 0 && (
        <div className="chips" role="group" aria-label="Recent"><span>Recent</span>{recent.map(chip)}</div>
      )}
      {sortedGroups(ledger.groups).map((group) => {
        const inGroup = choices.filter((c) => c.groupId === group.id)
        return inGroup.length > 0 && (
          <div className="chips" role="group" aria-label={group.name} key={group.id}
            style={groupColour(ledger.groups, group.id)}>
            <span className="dot">{group.name}</span>{inGroup.map(chip)}
          </div>
        )
      })}
      {adding
        ? <NewCategory onDone={(c) => { onChange(c.id); setAdding(false) }} onCancel={() => setAdding(false)} />
        : <button type="button" className="chip new" onClick={() => setAdding(true)}>+ New category</button>}
    </fieldset>
  )
}
