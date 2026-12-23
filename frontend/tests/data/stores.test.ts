import { createClient } from '@supabase/supabase-js'
import { describe, expect, it, vi } from 'vitest'
import { createDemoStore } from '../../src/data/demoStore.ts'
import { messageFor, StoreError } from '../../src/data/errors.ts'
import { createSupabaseSession } from '../../src/data/supabaseSession.ts'
import { createSupabaseStore } from '../../src/data/supabaseStore.ts'

type Handler = (url: URL, init: RequestInit) => Response | Promise<Response>
/** The real Supabase client, with only the network replaced. */
function storeWith(handler: Handler) {
  const fetch = vi.fn(async (url: any, init: any) => handler(new URL(String(url)), init))
  const db = createClient('https://example.supabase.co', 'public-key', {
    auth: { persistSession: false, autoRefreshToken: false }, global: { fetch },
  })
  return { store: createSupabaseStore(db), session: createSupabaseSession(db), fetch }
}
const json = (body: unknown, status = 200) => Response.json(body, { status })
const failWith = (code: string, status = 400) => storeWith(() => json({ code, message: 'raw database text' }, status)).store
const row = (i: number) =>
  ({ id: String(i), category_id: 'c', amount: 0.29, spent_on: '2026-12-01', name: null, description: null })
const expense = { id: 'e1', categoryId: 'c', cents: 125050, date: '2026-12-01', name: null, description: null }

describe('Supabase store', () => {
  it('loads every expense when there are more than one request returns', async () => {
    const rows = Array.from({ length: 2500 }, (_, i) => row(i))
    const { store } = storeWith((url) => {
      if (!url.pathname.endsWith('/expenses')) return json([])
      const from = Number(url.searchParams.get('offset'))
      return json(rows.slice(from, from + Number(url.searchParams.get('limit'))))
    })
    const { expenses } = await store.loadLedger()
    expect(expenses.map((e) => e.id)).toEqual(rows.map((r) => r.id))
    expect(expenses[0]!.cents).toBe(29)
  })

  it('sends a new expense so that repeating it cannot add a second one', async () => {
    const { store, fetch } = storeWith(() => json({ ...row(1), id: 'e1', amount: 1250.5 }, 201))
    expect((await store.addExpense(expense)).cents).toBe(125050)
    const init = fetch.mock.calls[0]![1]
    expect(new Headers(init.headers).get('prefer')).toContain('resolution=merge-duplicates')
    expect(JSON.parse(init.body)).toEqual(expect.objectContaining({ id: 'e1', amount: '1250.50' }))
  })

  it.each([['23505', 'duplicate'], ['23503', 'in-use'], ['42501', 'denied'], ['PGRST116', 'missing'], ['XX000', 'unknown']])(
    'turns database error %s into “%s”', async (code, kind) => {
      const error = await failWith(code).addGroup({ name: 'x', nowAndThen: false, position: 3 }).catch((e) => e)
      expect(error).toBeInstanceOf(StoreError)
      expect(error.kind).toBe(kind)
      expect(messageFor(error)).not.toContain('raw database text')
    })

  it('says offline when the network fails', async () => {
    const { store } = storeWith(() => { throw new TypeError('Failed to fetch') })
    await expect(store.deleteExpense('e1')).rejects.toMatchObject({ kind: 'offline' })
  })
})

describe('Supabase login', () => {
  it('asks for a code, then sends it back with the same address', async () => {
    const { session, fetch } = storeWith((url) => url.pathname.endsWith('/verify')
      ? json({ access_token: 'a.b.c', refresh_token: 'r', expires_in: 3600, token_type: 'bearer', user: { id: 'me' } }) : json({}))
    await session.sendCode('me@example.com')
    await session.logIn('me@example.com', '123456')
    const sent = fetch.mock.calls.map(([url, init]) => [new URL(String(url)).pathname, JSON.parse(init.body)])
    expect(sent).toEqual([
      ['/auth/v1/otp', expect.objectContaining({ email: 'me@example.com' })],
      ['/auth/v1/verify', expect.objectContaining({ email: 'me@example.com', token: '123456', type: 'email' })],
    ])
  })

  it.each([
    [403, { code: 403, msg: 'not_invited' }, 'not-invited'],
    [403, { code: 403, error_code: 'otp_expired', msg: 'raw text' }, 'bad-code'],
    [429, { code: 429, error_code: 'over_email_send_rate_limit', msg: 'raw text' }, 'too-many'],
    [500, { code: 500, error_code: 'unexpected_failure', msg: 'Error sending confirmation email' }, 'email-failed'],
    [500, { code: 500, error_code: 'unexpected_failure', msg: 'raw text' }, 'unknown'],
  ])('turns a %s answer %j into “%s”', async (status, body, kind) => {
    const { session } = storeWith(() => json(body, status))
    const error = await session.sendCode('me@example.com').catch((e) => e)
    expect(error).toMatchObject({ kind })
    expect(messageFor(error)).not.toMatch(/raw text|not_invited/)
  })

  it('says offline when the network fails', async () => {
    const { session } = storeWith(() => { throw new TypeError('Failed to fetch') })
    await expect(session.sendCode('me@example.com')).rejects.toMatchObject({ kind: 'offline' })
  })
})

describe('demo store follows the same rules', () => {
  it('repeats an add safely, refuses used names and keeps used groups', async () => {
    const store = createDemoStore()
    await store.startAccount('INR')
    await store.startAccount('INR')
    await store.addExpense(expense)
    await store.addExpense(expense)
    const { groups, categories, expenses } = await store.loadLedger()
    expect([groups.length, categories.length, expenses.length]).toEqual([3, 16, 1])
    await expect(store.addCategory({ name: ' shoes', groupId: groups[0]!.id })).rejects.toMatchObject({ kind: 'duplicate' })
    await expect(store.deleteGroup(groups[0]!.id)).rejects.toMatchObject({ kind: 'in-use' })
    await expect(store.updateExpense({ ...expense, id: 'gone' })).rejects.toMatchObject({ kind: 'missing' })
  })
})
