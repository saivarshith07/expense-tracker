import { newId } from '../domain/newId.ts'
import type { Category, Group, Ledger } from '../domain/types.ts'
import { sampleExpenses } from './demoSamples.ts'
import { StoreError } from './errors.ts'
import type { Account, Backend, Friend, Session, Store } from './store.ts'

/** The same starting list as `start_account` in the database. */
const PREDEFINED: [string, boolean, string[]][] = [
  ['Essentials', false, ['Food', 'Groceries', 'Rent', 'Bills', 'Fuel & transport', 'Toiletries']],
  ['Lifestyle', false, ['Restaurants', 'Entertainment', 'Skincare']],
  ['Occasional', true,
    ['Clothes', 'Shoes', 'Bike servicing', 'Medical', 'Gifts', 'Repairs', 'Insurance', 'Other']],
]

export type DemoState = { account: Account; ledger: Ledger; friends: Friend[] }

export const emptyDemo = (): DemoState => ({
  account: { invited: true, admin: true, currency: null },
  ledger: { groups: [], categories: [], expenses: [] },
  friends: [{ email: 'you@example.com', admin: true, joined: true }],
})

const sameName = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase()

function assertFree(list: { id: string; name: string }[], name: string | undefined, id?: string) {
  if (name && list.some((x) => x.id !== id && sameName(x.name, name))) throw new StoreError('duplicate')
}

/** Follows the database's rules in memory, for tests and for trying the app without Supabase. */
export function createDemoStore(state = emptyDemo(), onChange: (state: DemoState) => void = () => {}): Store {
  const { ledger } = state
  const saved = <T>(value: T): T => { onChange(state); return structuredClone(value) }

  function change<T extends { id: string }>(list: T[], id: string, update: Partial<Omit<T, 'id'>>): T {
    const item = list.find((x) => x.id === id)
    if (!item) throw new StoreError('missing')
    return Object.assign(item, update)
  }

  return {
    account: async () => structuredClone(state.account),
    async startAccount(currency) {
      if (state.account.currency) return
      state.account.currency = currency
      PREDEFINED.forEach(([name, nowAndThen, names], position) => {
        const group: Group = { id: newId(), name, nowAndThen, position }
        ledger.groups.push(group)
        ledger.categories.push(...names.map(
          (n): Category => ({ id: newId(), groupId: group.id, name: n, hidden: false })))
      })
      saved(null)
    },
    async setCurrency(currency) { state.account.currency = currency; saved(null) },
    loadLedger: async () => structuredClone(ledger),

    async addExpense(expense) {
      const existing = ledger.expenses.find((e) => e.id === expense.id)
      if (existing) Object.assign(existing, expense)
      else ledger.expenses.push({ ...expense })
      return saved(expense)
    },
    updateExpense: async (expense) => saved(change(ledger.expenses, expense.id, expense)),
    async deleteExpense(id) {
      ledger.expenses = ledger.expenses.filter((e) => e.id !== id)
      saved(null)
    },

    async addCategory({ name, groupId }) {
      assertFree(ledger.categories, name)
      const category: Category = { id: newId(), groupId, name, hidden: false }
      ledger.categories.push(category)
      return saved(category)
    },
    async updateCategory(id, update) {
      assertFree(ledger.categories, update.name, id)
      return saved(change(ledger.categories, id, update))
    },
    async addGroup(input) {
      assertFree(ledger.groups, input.name)
      const group: Group = { id: newId(), ...input }
      ledger.groups.push(group)
      return saved(group)
    },
    async updateGroup(id, update) {
      assertFree(ledger.groups, update.name, id)
      return saved(change(ledger.groups, id, update))
    },
    async deleteGroup(id) {
      if (ledger.categories.some((c) => c.groupId === id)) throw new StoreError('in-use')
      ledger.groups = ledger.groups.filter((g) => g.id !== id)
      saved(null)
    },

    listFriends: async () => structuredClone(state.friends),
    async inviteFriend(email) {
      if (state.friends.some((f) => f.email === email)) throw new StoreError('duplicate')
      state.friends.push({ email, admin: false, joined: false })
      saved(null)
    },
    async removeFriend(email) {
      state.friends = state.friends.filter((f) => f.admin || f.email !== email)
      saved(null)
    },
  }
}

const KEY = 'expense-tracker-demo'

/** Demo mode for the browser: always logged in, saved only on this device. */
export function createDemoBackend(storage: Storage = localStorage): Backend {
  const stored = storage.getItem(KEY)
  const state = stored ? (JSON.parse(stored) as DemoState) : emptyDemo()
  let tell: (userId: string | null) => void = () => {}
  const session: Session = {
    watch(callback) { tell = callback; callback('demo'); return () => { tell = () => {} } },
    async sendCode() {}, // Any code works in the demo.
    async logIn() { tell('demo') },
    async logOut() { tell(null) },
  }
  const save = () => storage.setItem(KEY, JSON.stringify(state))
  const store = createDemoStore(state, save)
  async function startAccount(currency: string) {
    await store.startAccount(currency)
    if (state.ledger.expenses.length === 0) state.ledger.expenses.push(...sampleExpenses(state.ledger))
    save()
  }
  return { store: { ...store, startAccount }, session }
}
