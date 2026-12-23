import type { Category, Expense, Group, Ledger } from '../domain/types.ts'

export type Account = { invited: boolean; admin: boolean; currency: string | null }
export type Friend = { email: string; admin: boolean; joined: boolean }

/** Everything the app needs from a backend. The screens know only this. */
export interface Store {
  account(): Promise<Account>
  startAccount(currency: string): Promise<void>
  setCurrency(currency: string): Promise<void>
  loadLedger(): Promise<Ledger>

  /** Safe to repeat with the same id: a retry never adds a second expense. */
  addExpense(expense: Expense): Promise<Expense>
  updateExpense(expense: Expense): Promise<Expense>
  deleteExpense(id: string): Promise<void>

  addCategory(input: Pick<Category, 'name' | 'groupId'>): Promise<Category>
  updateCategory(id: string, change: Partial<Omit<Category, 'id'>>): Promise<Category>
  addGroup(input: Omit<Group, 'id'>): Promise<Group>
  updateGroup(id: string, change: Partial<Omit<Group, 'id'>>): Promise<Group>
  deleteGroup(id: string): Promise<void>

  listFriends(): Promise<Friend[]>
  inviteFriend(email: string): Promise<void>
  removeFriend(email: string): Promise<void>
}

/** Who is logged in on this device. */
export interface Session {
  /** Calls back now and on every change. Returns a function that stops it. */
  watch(callback: (userId: string | null) => void): () => void
  /** Emails a login code to an invited address. */
  sendCode(email: string): Promise<void>
  logIn(email: string, code: string): Promise<void>
  logOut(): Promise<void>
}

export type Backend = { store: Store; session: Session }
