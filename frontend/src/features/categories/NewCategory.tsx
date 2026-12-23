import { useState, type KeyboardEvent } from 'react'
import { sortedGroups } from '../../domain/summary.ts'
import type { Category } from '../../domain/types.ts'
import { useLedger } from '../../state/LedgerContext.tsx'
import { useSubmit } from '../../state/useSubmit.ts'
import { Field } from '../../ui/Field.tsx'
import { ErrorNote } from '../../ui/Message.tsx'

type Props = { groupId?: string; onDone: (category: Category) => void; onCancel: () => void }

/** Used inside the expense form too, so it is not a form of its own. */
export function NewCategory({ groupId: startIn, onDone, onCancel }: Props) {
  const { ledger, actions } = useLedger()
  const groups = sortedGroups(ledger.groups)
  const [name, setName] = useState('')
  const [groupId, setGroupId] = useState(startIn ?? groups[0]?.id ?? '')
  const [invalid, setInvalid] = useState<string>()
  const { submit, pending, error } = useSubmit()

  const typed = name.trim()
  const removed = ledger.categories.find((c) => c.hidden && c.name.toLowerCase() === typed.toLowerCase())

  async function add() {
    if (!typed) { setInvalid('Enter a name.'); return }
    await submit(async () => onDone(await actions.addCategory({ name: typed, groupId })))
  }
  async function restore(category: Category) {
    await submit(async () => {
      await actions.updateCategory(category.id, { hidden: false })
      onDone(category)
    })
  }
  function onKeyDown(event: KeyboardEvent) {
    if (event.key !== 'Enter') return
    event.preventDefault() // Enter must not save the expense around it.
    if (removed) void restore(removed)
    else void add()
  }

  return (
    <div className="panel" role="group" aria-label="New category">
      <div className="pair">
        <Field label="Category name" error={invalid}>
          {(control) => (
            <input {...control} autoFocus maxLength={40} autoComplete="off" value={name} onKeyDown={onKeyDown}
              onChange={(e) => { setName(e.target.value); setInvalid(undefined) }} />
          )}
        </Field>
        <Field label="Group">
          {(control) => (
            <select {...control} value={groupId} onChange={(e) => setGroupId(e.target.value)}>
              {groups.map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}
            </select>
          )}
        </Field>
      </div>
      {removed && <p>You removed “{removed.name}” earlier.</p>}
      <div className="actions">
        {removed
          ? <button type="button" className="primary" disabled={pending} onClick={() => restore(removed)}>Restore it</button>
          : <button type="button" className="primary" disabled={pending} onClick={add}>Add category</button>}
        <button type="button" className="quiet" onClick={onCancel}>Cancel</button>
      </div>
      <ErrorNote>{error}</ErrorNote>
    </div>
  )
}
