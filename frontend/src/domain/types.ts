export type Group = { id: string; name: string; nowAndThen: boolean; position: number }
export type Category = { id: string; groupId: string; name: string; hidden: boolean }

/** Money is whole cents, and dates are plain `YYYY-MM-DD`, so neither can drift. */
export type Expense = {
  id: string
  categoryId: string
  cents: number
  date: string
  name: string | null
  description: string | null
}

export type Ledger = { groups: Group[]; categories: Category[]; expenses: Expense[] }

/** `YYYY` for a year or `YYYY-MM` for a month. */
export type Period = string
