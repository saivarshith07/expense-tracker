import { useState, type FormEvent, type ReactNode } from 'react'
import type { Group } from '../../domain/types.ts'
import { useSubmit } from '../../state/useSubmit.ts'
import { Field } from '../../ui/Field.tsx'
import { ErrorNote } from '../../ui/Message.tsx'

type Values = Pick<Group, 'name' | 'nowAndThen'>
type Props = {
  title: string; saveLabel: string; initial?: Values
  onSave: (values: Values) => Promise<unknown>; onDone: () => void; children?: ReactNode
}

export function GroupForm({ title, saveLabel, initial, onSave, onDone, children }: Props) {
  const [name, setName] = useState(initial?.name ?? '')
  const [nowAndThen, setNowAndThen] = useState(initial?.nowAndThen ?? false)
  const [invalid, setInvalid] = useState<string>()
  const { submit, pending, error } = useSubmit()

  async function save(event: FormEvent) {
    event.preventDefault()
    // When this is opened from the expense form, saving a group must not also save the expense.
    event.stopPropagation()
    if (!name.trim()) { setInvalid('Enter a name.'); return }
    if (await submit(() => onSave({ name: name.trim(), nowAndThen }))) onDone()
  }
  return (
    <form className="panel" onSubmit={save} aria-label={title} noValidate>
      <Field label="Group name" error={invalid}>
        {(control) => (
          <input {...control} autoFocus maxLength={40} autoComplete="off" value={name}
            onChange={(e) => { setName(e.target.value); setInvalid(undefined) }} />
        )}
      </Field>
      <label className="check">
        <input type="checkbox" checked={nowAndThen} onChange={(e) => setNowAndThen(e.target.checked)} />
        <span>Now and then<small>Left out of your regular monthly total, like Occasional</small></span>
      </label>
      <div className="actions">
        <button className="primary" disabled={pending}>{saveLabel}</button>
        <button type="button" className="quiet" onClick={onDone}>Cancel</button>
        {children}
      </div>
      <ErrorNote>{error}</ErrorNote>
    </form>
  )
}
