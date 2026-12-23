import { useState } from 'react'
import type { Group } from '../../domain/types.ts'
import { useLedger } from '../../state/LedgerContext.tsx'
import { useSubmit } from '../../state/useSubmit.ts'
import { Icon } from '../../ui/Icon.tsx'
import { ErrorNote } from '../../ui/Message.tsx'
import { groupColour } from '../../ui/groupColour.ts'
import { CategoryRow } from './CategoryRow.tsx'
import { GroupForm } from './GroupForm.tsx'
import { NewCategory } from './NewCategory.tsx'

export function GroupSection({ group }: { group: Group }) {
  const { ledger, actions } = useLedger()
  const [editing, setEditing] = useState(false)
  const [adding, setAdding] = useState(false)
  const { submit, pending, error } = useSubmit()
  const categories = ledger.categories
    .filter((c) => c.groupId === group.id && !c.hidden)
    .sort((a, b) => a.name.localeCompare(b.name))

  return (
    <section className="card group" style={groupColour(ledger.groups, group.id)} aria-label={group.name}>
      {editing ? (
        <GroupForm title={`Edit ${group.name}`} saveLabel="Save" initial={group}
          onSave={(values) => actions.updateGroup(group.id, values)} onDone={() => setEditing(false)}>
          {ledger.groups.length > 1 && (
            <button type="button" className="quiet end" disabled={pending}
              onClick={() => submit(() => actions.deleteGroup(group.id))}>Remove group</button>
          )}
        </GroupForm>
      ) : (
        <div className="row heading">
          <h2 className="dot grow">{group.name}{group.nowAndThen && <small>Now and then</small>}</h2>
          <button type="button" className="quiet" aria-label={`Edit group ${group.name}`} onClick={() => setEditing(true)}>Edit</button>
        </div>
      )}
      <ErrorNote>{error}</ErrorNote>
      <ul>
        {categories.map((c) => <CategoryRow key={c.id} category={c} />)}
        <li>
          {adding ? (
            <NewCategory groupId={group.id} onDone={() => setAdding(false)} onCancel={() => setAdding(false)} />
          ) : (
            <button type="button" className="row add-row" aria-label={`Add category to ${group.name}`} onClick={() => setAdding(true)}>
              <Icon name="plus" /><span>Add category</span>
            </button>
          )}
        </li>
      </ul>
    </section>
  )
}
