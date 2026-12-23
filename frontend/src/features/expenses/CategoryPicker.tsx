import { useState } from 'react'
import { nextGroupPosition, recentCategories, sortedGroups } from '../../domain/summary.ts'
import type { Category } from '../../domain/types.ts'
import { useLedger } from '../../state/LedgerContext.tsx'
import { CategoryIcon } from '../../ui/CategoryIcon.tsx'
import { Dropdown, type Choice } from '../../ui/Dropdown.tsx'
import { Field } from '../../ui/Field.tsx'
import { groupColour } from '../../ui/groupColour.ts'
import { Modal } from '../../ui/Modal.tsx'
import { GroupForm } from '../categories/GroupForm.tsx'
import { NewCategory } from '../categories/NewCategory.tsx'

type Props = { value: string | null; error?: string | undefined; onChange: (categoryId: string | null) => void }

/** Group shortens the category list. Category is what gets saved. */
export function CategoryPicker({ value, error, onChange }: Props) {
  const { ledger, actions } = useLedger()
  const [adding, setAdding] = useState(false)
  const [addingGroup, setAddingGroup] = useState(false)
  // An old expense may use a removed category, which still has to show as chosen.
  const usable = ledger.categories.filter((c) => !c.hidden || c.id === value)
  const chosen = usable.find((c) => c.id === value)
  const [wantedGroup, setWantedGroup] = useState<string | null>(chosen?.groupId ?? null)
  const groups = sortedGroups(ledger.groups)
  // The group may have been deleted on another device since it was picked.
  const groupId = groups.some((g) => g.id === wantedGroup) ? wantedGroup : null
  // The shortcuts follow the chosen group, like the list does.
  const recent = recentCategories({ ...ledger, categories: usable.filter((c) => !groupId || c.groupId === groupId) })

  const pick = (category: Category) => { setWantedGroup(category.groupId); onChange(category.id) }
  /** `null` is no group chosen, which lists every category. */
  function pickGroup(id: string | null) {
    setWantedGroup(id)
    // A category from another group would no longer match what the two fields say.
    if (id && chosen && chosen.groupId !== id) onChange(null)
  }
  const categoryChoices = groups.filter((g) => !groupId || g.id === groupId).flatMap((group) =>
    usable.filter((c) => c.groupId === group.id).sort((a, b) => a.name.localeCompare(b.name)).map((c): Choice => ({
      value: c.id, label: c.name, style: groupColour(ledger.groups, group.id),
      icon: <span className="tile small"><CategoryIcon name={c.name} /></span>,
      ...(groupId ? {} : { section: group.name }),
    })))

  return (
    <div className="picker">
      {/* A handful of groups is quicker to tap than to open a list for. */}
      <div className="field">
        <div className="label-row">
          <span className="label" aria-hidden="true">Group</span>
          <button type="button" className="link" onClick={() => setAddingGroup(true)}>+ New group</button>
        </div>
        <div className="chips" role="group" aria-label="Group">
          {groups.map((g) => (
            <button key={g.id} type="button" className="chip" aria-pressed={g.id === groupId}
              style={groupColour(ledger.groups, g.id)}
              // Tapping the chosen group again clears it.
              onClick={() => pickGroup(g.id === groupId ? null : g.id)}>
              <span className="dot" />{g.name}
            </button>
          ))}
        </div>
      </div>
      {addingGroup && (
        <Modal title="New group" focus="field" onClose={() => setAddingGroup(false)}>
          {(close) => (
            <GroupForm title="New group" saveLabel="Add group" onDone={close}
              onSave={async (values) => pickGroup((await actions.addGroup({ ...values, position: nextGroupPosition(ledger.groups) })).id)} />
          )}
        </Modal>
      )}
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
        <div className="recent" role="group" aria-label="Recent categories">
          <span className="label" aria-hidden="true">Recent</span>
          {recent.map((c) => (
            <button key={c.id} type="button" className="chip outline" aria-pressed={c.id === value}
              style={groupColour(ledger.groups, c.groupId)} onClick={() => pick(c)}>
              <CategoryIcon name={c.name} />{c.name}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
