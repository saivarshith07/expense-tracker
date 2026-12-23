import { useRef, useState, type FormEvent, type ReactNode } from 'react'
import { todayISO } from '../../domain/dates.ts'
import type { Expense } from '../../domain/types.ts'
import { useSubmit } from '../../state/useSubmit.ts'
import { Field } from '../../ui/Field.tsx'
import { ErrorNote } from '../../ui/Message.tsx'
import { CategoryPicker } from './CategoryPicker.tsx'
import { readDraft, type Draft, type DraftErrors } from './expenseDraft.ts'

type Props = {
  initial: Draft
  /** What was typed stays in place if this fails. */
  onSave: (expense: Expense) => Promise<void>
  onSaved: (expense: Expense) => void
  children?: ReactNode
}

export function ExpenseForm({ initial, onSave, onSaved, children }: Props) {
  const [draft, setDraft] = useState(initial)
  const [errors, setErrors] = useState<DraftErrors>({})
  const { submit, pending, error } = useSubmit()
  const form = useRef<HTMLFormElement>(null)

  const set = (change: Partial<Draft>, field?: keyof DraftErrors) => {
    setDraft((d) => ({ ...d, ...change }))
    if (field) setErrors((e) => ({ ...e, [field]: undefined }))
  }

  async function save(event: FormEvent) {
    event.preventDefault()
    const result = readDraft(draft)
    if (!result.ok) {
      setErrors(result.errors)
      requestAnimationFrame(() => form.current?.querySelector<HTMLElement>('[aria-invalid]')?.focus())
      return
    }
    if (await submit(() => onSave(result.expense))) onSaved(result.expense)
  }

  return (
    <form ref={form} onSubmit={save} noValidate className="expense-form">
      <div className="pair">
        <Field label="Amount" error={errors.amount}>
          {(control) => (
            <input {...control} className="amount" inputMode="decimal" autoComplete="off" autoFocus placeholder="0"
              value={draft.amount} onChange={(e) => set({ amount: e.target.value }, 'amount')} />
          )}
        </Field>
        <Field label="Date" error={errors.date}>
          {(control) => (
            <input {...control} type="date" max={todayISO()} value={draft.date}
              onChange={(e) => set({ date: e.target.value }, 'date')} />
          )}
        </Field>
      </div>
      <CategoryPicker value={draft.categoryId} error={errors.category}
        onChange={(categoryId) => set({ categoryId }, 'category')} />
      <Field label="Name (optional)">
        {(control) => (
          <input {...control} maxLength={80} autoComplete="off" value={draft.name}
            onChange={(e) => set({ name: e.target.value })} />
        )}
      </Field>
      <Field label="Description (optional)">
        {(control) => (
          <textarea {...control} rows={2} maxLength={500} value={draft.description}
            onChange={(e) => set({ description: e.target.value })} />
        )}
      </Field>
      <div className="save-bar">
        <ErrorNote>{error}</ErrorNote>
        <button className="primary" disabled={pending}>{pending ? 'Saving…' : 'Save expense'}</button>
      </div>
      {children && <div className="more">{children}</div>}
    </form>
  )
}
