import { useState, type FormEvent } from 'react'
import { sortedGroups } from '../../domain/summary.ts'
import type { Category } from '../../domain/types.ts'
import { useLedger } from '../../state/LedgerContext.tsx'
import { useSubmit } from '../../state/useSubmit.ts'
import { CategoryIcon } from '../../ui/CategoryIcon.tsx'
import { Field } from '../../ui/Field.tsx'
import { Icon } from '../../ui/Icon.tsx'
import { ErrorNote } from '../../ui/Message.tsx'

export function CategoryRow({ category }: { category: Category }) {
  const [editing, setEditing] = useState(false)
  if (editing) return <li><EditCategory category={category} onDone={() => setEditing(false)} /></li>
  return (
    <li>
      <button type="button" className="row" aria-label={`Edit ${category.name}`} onClick={() => setEditing(true)}>
        <span className="tile small"><CategoryIcon name={category.name} /></span>
        <span className="grow">{category.name}</span>
        <Icon name="edit" />
      </button>
    </li>
  )
}

function EditCategory({ category, onDone }: { category: Category; onDone: () => void }) {
  const { ledger, actions } = useLedger()
  const [name, setName] = useState(category.name)
  const [groupId, setGroupId] = useState(category.groupId)
  const [invalid, setInvalid] = useState<string>()
  const { submit, pending, error } = useSubmit()

  const used = ledger.expenses.filter((e) => e.categoryId === category.id).length
  const moving = groupId !== category.groupId && used > 0
  const update = async (change: Partial<Omit<Category, 'id'>>) => {
    if (await submit(() => actions.updateCategory(category.id, change))) onDone()
  }
  function save(event: FormEvent) {
    event.preventDefault()
    if (!name.trim()) { setInvalid('Enter a name.'); return }
    void update({ name: name.trim(), groupId })
  }

  return (
    <form className="panel" onSubmit={save} aria-label={`Edit ${category.name}`} noValidate>
      <div className="pair">
        <Field label="Name" error={invalid}>
          {(control) => (
            <input {...control} autoFocus maxLength={40} value={name}
              onChange={(e) => { setName(e.target.value); setInvalid(undefined) }} />
          )}
        </Field>
        <Field label="Group">
          {(control) => (
            <select {...control} value={groupId} onChange={(e) => setGroupId(e.target.value)}>
              {sortedGroups(ledger.groups).map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}
            </select>
          )}
        </Field>
      </div>
      {moving && <p>This also moves {used === 1 ? 'its 1 past expense' : `its ${used} past expenses`}.</p>}
      <div className="actions">
        <button className="primary" disabled={pending}>Save</button>
        <button type="button" className="quiet" onClick={onDone}>Cancel</button>
        <button type="button" className="quiet end" disabled={pending}
          onClick={() => update({ hidden: !category.hidden })}>
          {category.hidden ? 'Restore' : 'Remove'}
        </button>
      </div>
      {!category.hidden && <p className="muted">Removing hides it from the list. Past expenses keep it.</p>}
      <ErrorNote>{error}</ErrorNote>
    </form>
  )
}
