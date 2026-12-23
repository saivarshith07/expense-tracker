import { useRef, useState, type FormEvent, type ReactNode } from 'react'
import { todayISO } from '../../domain/dates.ts'
import { currencySymbol } from '../../domain/money.ts'
import type { Expense } from '../../domain/types.ts'
import { useLedger } from '../../state/LedgerContext.tsx'
import { useSubmit } from '../../state/useSubmit.ts'
import { Field } from '../../ui/Field.tsx'
import { ErrorNote } from '../../ui/Message.tsx'
import { CategoryPicker } from './CategoryPicker.tsx'
import { readDraft, type Draft, type DraftErrors } from './expenseDraft.ts'

type Props = {
  initial: Draft
  saveLabel: string
  /** What was typed stays in place if this fails. */
  onSave: (expense: Expense) => Promise<void>
  onSaved: (expense: Expense) => void
  children?: ReactNode
}

export function ExpenseForm({ initial, saveLabel, onSave, onSaved, children }: Props) {
  const { currency } = useLedger()
  const [draft, setDraft] = useState(initial)
  const [errors, setErrors] = useState<DraftErrors>({})
  const [describing, setDescribing] = useState(initial.description !== '')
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
      <Field label="Name (optional)">
        {(control) => (
          <input {...control} maxLength={80} autoComplete="off" placeholder="e.g. Running shoes"
            value={draft.name} onChange={(e) => set({ name: e.target.value })} />
        )}
      </Field>
      <div className="pair">
        <Field label="Amount" error={errors.amount}>
          {(control) => (
            <span className="money-input">
              <span aria-hidden="true">{currencySymbol(currency)}</span>
              <input {...control} className="amount" inputMode="decimal" autoComplete="off" placeholder="0"
                value={draft.amount} onChange={(e) => set({ amount: e.target.value }, 'amount')} />
            </span>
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
      {describing ? (
        <Field label="Description (optional)">
          {(control) => (
            // Focused only when the person has just asked for it, not when editing an old one.
            <textarea {...control} rows={2} maxLength={500} autoFocus={initial.description === ''}
              value={draft.description} onChange={(e) => set({ description: e.target.value })} />
          )}
        </Field>
      ) : (
        <button type="button" className="link start" onClick={() => setDescribing(true)}>+ Add a description</button>
      )}
      <div className="save-bar">
        <ErrorNote>{error}</ErrorNote>
        <button className="primary" disabled={pending}>{pending ? 'Saving…' : saveLabel}</button>
      </div>
      {children && <div className="more">{children}</div>}
    </form>
  )
}
