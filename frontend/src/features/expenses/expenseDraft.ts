import { todayISO } from '../../domain/dates.ts'
import { amountText, parseAmount } from '../../domain/money.ts'
import { newId } from '../../domain/newId.ts'
import type { Expense } from '../../domain/types.ts'

/** What is in the form, exactly as typed. */
export type Draft = {
  id: string; amount: string; date: string; categoryId: string | null; name: string; description: string
}
export type DraftErrors = Partial<Record<'amount' | 'date' | 'category', string>>

const EARLIEST = '2000-01-01'

export const newDraft = (): Draft =>
  ({ id: newId(), amount: '', date: todayISO(), categoryId: null, name: '', description: '' })

export const draftFrom = (e: Expense): Draft => ({
  id: e.id, amount: amountText(e.cents), date: e.date, categoryId: e.categoryId,
  name: e.name ?? '', description: e.description ?? '',
})

export function readDraft(draft: Draft, today = todayISO()):
  { ok: true; expense: Expense } | { ok: false; errors: DraftErrors } {
  const cents = parseAmount(draft.amount)
  const errors: DraftErrors = {}
  if (cents === null) errors.amount = 'Enter an amount above zero, such as 450 or 99.50.'
  if (!draft.categoryId) errors.category = 'Choose a category.'
  if (!draft.date) errors.date = 'Choose a date.'
  else if (draft.date > today) errors.date = 'The date can’t be in the future.'
  else if (draft.date < EARLIEST) errors.date = 'Check the year.'
  if (cents === null || !draft.categoryId || errors.date) return { ok: false, errors }
  return {
    ok: true,
    expense: {
      id: draft.id, cents, date: draft.date, categoryId: draft.categoryId,
      name: draft.name.trim() || null, description: draft.description.trim() || null,
    },
  }
}
