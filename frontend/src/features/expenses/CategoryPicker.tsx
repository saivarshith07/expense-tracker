import { useState } from 'react'
import { recentCategories, sortedGroups } from '../../domain/summary.ts'
import type { Category } from '../../domain/types.ts'
import { useLedger } from '../../state/LedgerContext.tsx'
import { CategoryIcon } from '../../ui/CategoryIcon.tsx'
import { Dropdown, type Choice } from '../../ui/Dropdown.tsx'
import { Field } from '../../ui/Field.tsx'
import { groupColour } from '../../ui/groupColour.ts'
import { NewCategory } from '../categories/NewCategory.tsx'

type Props = { value: string | null; error?: string | undefined; onChange: (categoryId: string | null) => void }

const ALL_GROUPS = ''

/** Group shortens the category list. Category is what gets saved. */
export function CategoryPicker({ value, error, onChange }: Props) {
  const { ledger } = useLedger()
  const [adding, setAdding] = useState(false)
  // An old expense may use a removed category, which still has to show as chosen.
  const usable = ledger.categories.filter((c) => !c.hidden || c.id === value)
  const chosen = usable.find((c) => c.id === value)
  const [wantedGroup, setWantedGroup] = useState<string | null>(chosen?.groupId ?? null)
  const groups = sortedGroups(ledger.groups)
  // The group may have been deleted on another device since it was picked.
  const groupId = groups.some((g) => g.id === wantedGroup) ? wantedGroup : null
  const recent = recentCategories(ledger)

  const pick = (category: Category) => { setWantedGroup(category.groupId); onChange(category.id) }
  function pickGroup(id: string) {
    setWantedGroup(id === ALL_GROUPS ? null : id)
    // A category from another group would no longer match what the two fields say.
    if (id !== ALL_GROUPS && chosen && chosen.groupId !== id) onChange(null)
  }

  const groupChoices: Choice[] = [
    { value: ALL_GROUPS, label: 'All groups', icon: <span className="dot" /> },
    ...groups.map((g) => ({ value: g.id, label: g.name, style: groupColour(ledger.groups, g.id), icon: <span className="dot" /> })),
  ]
  const categoryChoices = groups.filter((g) => !groupId || g.id === groupId).flatMap((group) =>
    usable.filter((c) => c.groupId === group.id).sort((a, b) => a.name.localeCompare(b.name)).map((c): Choice => ({
      value: c.id, label: c.name, style: groupColour(ledger.groups, group.id),
      icon: <span className="tile small"><CategoryIcon name={c.name} /></span>,
      ...(groupId ? {} : { section: group.name }),
    })))

  return (
    <div className="picker">
      <Field label="Group">
        {(control) => (
          <Dropdown control={control} label="Group" title="Choose a group" placeholder="All groups"
            value={groupId ?? ALL_GROUPS} choices={groupChoices} onChange={pickGroup} />
        )}
      </Field>
      <Field label="Category" error={error}
        aside={!adding && <button type="button" className="link" onClick={() => setAdding(true)}>+ New category</button>}>
        {(control) => (
          <Dropdown control={control} label="Category" title="Choose a category" placeholder="Choose a category"
            value={value} choices={categoryChoices}
            onChange={(id) => { const category = usable.find((c) => c.id === id); if (category) pick(category) }} />
        )}
      </Field>
      {adding && (
        <NewCategory {...(groupId ? { groupId } : {})} onDone={(c) => { pick(c); setAdding(false) }} onCancel={() => setAdding(false)} />
      )}
      {!adding && recent.length > 0 && (
        <div className="chips" role="group" aria-label="Recent categories">
          {recent.map((c) => (
            <button key={c.id} type="button" className="chip" aria-pressed={c.id === value}
              style={groupColour(ledger.groups, c.groupId)} onClick={() => pick(c)}>
              <CategoryIcon name={c.name} />{c.name}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
