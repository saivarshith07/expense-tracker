import { amountText } from './money.ts'
import { newestFirst } from './summary.ts'
import type { Ledger } from './types.ts'

/** Text a person typed. A leading quote stops spreadsheets running it as a formula. */
function cell(text: string): string {
  const safe = /^[=+\-@\t\r]/.test(text) ? `'${text}` : text
  return /[",\r\n]/.test(safe) ? `"${safe.replaceAll('"', '""')}"` : safe
}

export function toCsv(ledger: Ledger, currency: string): string {
  const categories = new Map(ledger.categories.map((c) => [c.id, c]))
  const groups = new Map(ledger.groups.map((g) => [g.id, g]))
  const rows = newestFirst(ledger.expenses).map((e) => {
    const category = categories.get(e.categoryId)
    const group = category && groups.get(category.groupId)
    return [
      e.date, cell(group?.name ?? ''), cell(category?.name ?? ''),
      cell(e.name ?? ''), cell(e.description ?? ''), amountText(e.cents), currency,
    ].join(',')
  })
  return ['Date,Group,Category,Name,Description,Amount,Currency', ...rows].join('\r\n')
}
