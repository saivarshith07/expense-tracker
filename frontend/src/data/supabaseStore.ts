import type { SupabaseClient } from '@supabase/supabase-js'
import type { Category, Expense, Group } from '../domain/types.ts'
import { StoreError, type ErrorKind } from './errors.ts'
import type { Account, Friend, Store } from './store.ts'

const PAGE = 1000 // Supabase returns at most this many rows per request by default.

const KIND_BY_CODE: Record<string, ErrorKind> = {
  '23505': 'duplicate', '23503': 'in-use', '42501': 'denied', PGRST301: 'denied', PGRST303: 'denied', PGRST116: 'missing',
}

type Reply<T> = { data: T | null; error: { code?: string; message: string } | null; status: number }

async function run<T>(request: PromiseLike<Reply<T>>): Promise<NonNullable<T>> {
  let reply: Reply<T>
  try {
    reply = await request
  } catch (cause) {
    throw new StoreError('offline', cause)
  }
  const { data, error, status } = reply
  if (!error) return data as NonNullable<T>
  if (status === 0) throw new StoreError('offline', error)
  throw new StoreError(KIND_BY_CODE[error.code ?? ''] ?? 'unknown', error)
}

type ExpenseRow = {
  id: string; category_id: string; amount: number; spent_on: string
  name: string | null; description: string | null
}
type CategoryRow = { id: string; group_id: string; name: string; hidden: boolean }
type GroupRow = { id: string; name: string; now_and_then: boolean; position: number }

const EXPENSE = 'id, category_id, amount, spent_on, name, description'
const CATEGORY = 'id, group_id, name, hidden'
const GROUP = 'id, name, now_and_then, position'

const toExpense = (r: ExpenseRow): Expense => ({
  id: r.id, categoryId: r.category_id, cents: Math.round(Number(r.amount) * 100),
  date: r.spent_on, name: r.name, description: r.description,
})
const fromExpense = (e: Expense) => ({
  id: e.id, category_id: e.categoryId, amount: (e.cents / 100).toFixed(2),
  spent_on: e.date, name: e.name, description: e.description,
})
const toCategory = (r: CategoryRow): Category =>
  ({ id: r.id, groupId: r.group_id, name: r.name, hidden: r.hidden })
const fromCategory = (c: Partial<Category>) => ({ group_id: c.groupId, name: c.name, hidden: c.hidden })
const toGroup = (r: GroupRow): Group =>
  ({ id: r.id, name: r.name, nowAndThen: r.now_and_then, position: r.position })
const fromGroup = (g: Partial<Group>) =>
  ({ name: g.name, now_and_then: g.nowAndThen, position: g.position })

export function createSupabaseStore(db: SupabaseClient): Store {
  /** Reads a whole table a page at a time, in a fixed order so no row is skipped. */
  async function all<Row>(table: string, columns: string, order = ['id']): Promise<Row[]> {
    const rows: Row[] = []
    for (;;) {
      const page = await run<Row[]>(
        order.reduce((query, column) => query.order(column), db.from(table).select(columns)).range(rows.length, rows.length + PAGE - 1)
          .overrideTypes<Row[], { merge: false }>() as unknown as PromiseLike<Reply<Row[]>>,
      )
      rows.push(...page)
      if (page.length < PAGE) return rows
    }
  }

  return {
    account: () => run<Account>(db.rpc('my_account')),
    async startAccount(currency) { await run(db.rpc('start_account', { p_currency: currency })) },
    async setCurrency(currency) {
      // The policy limits this to the person's own row; the filter is required by the API.
      await run(db.from('profiles').update({ currency }).not('user_id', 'is', null).select('currency').single())
    },

    async loadLedger() {
      const [groups, categories, expenses] = await Promise.all([
        all<GroupRow>('groups', GROUP), all<CategoryRow>('categories', CATEGORY),
        // Oldest first, so the lists can show what was added last at the top of its day.
        all<ExpenseRow>('expenses', EXPENSE, ['created_at', 'id']),
      ])
      return {
        groups: groups.map(toGroup), categories: categories.map(toCategory),
        expenses: expenses.map(toExpense),
      }
    },

    addExpense: async (e) =>
      toExpense(await run(db.from('expenses').upsert(fromExpense(e)).select(EXPENSE).single<ExpenseRow>())),
    updateExpense: async (e) =>
      toExpense(await run(
        db.from('expenses').update(fromExpense(e)).eq('id', e.id).select(EXPENSE).single<ExpenseRow>())),
    async deleteExpense(id) { await run(db.from('expenses').delete().eq('id', id)) },

    addCategory: async (c) =>
      toCategory(await run(db.from('categories').insert(fromCategory(c)).select(CATEGORY).single<CategoryRow>())),
    updateCategory: async (id, c) =>
      toCategory(await run(
        db.from('categories').update(fromCategory(c)).eq('id', id).select(CATEGORY).single<CategoryRow>())),
    addGroup: async (g) =>
      toGroup(await run(db.from('groups').insert(fromGroup(g)).select(GROUP).single<GroupRow>())),
    updateGroup: async (id, g) =>
      toGroup(await run(db.from('groups').update(fromGroup(g)).eq('id', id).select(GROUP).single<GroupRow>())),
    async deleteGroup(id) { await run(db.from('groups').delete().eq('id', id)) },

    async listFriends() {
      const rows = await run<{ email: string; is_admin: boolean; joined: boolean }[]>(db.rpc('list_friends'))
      return rows.map((r): Friend => ({ email: r.email, admin: r.is_admin, joined: r.joined }))
    },
    async inviteFriend(email) { await run(db.from('invites').insert({ email })) },
    async removeFriend(email) { await run(db.from('invites').delete().eq('email', email)) },
  }
}
