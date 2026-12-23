import { readFileSync } from 'node:fs'
import { beforeEach, describe, expect, it } from 'vitest'
import { ADMIN, ALICE, BOB, STRANGER, freshDb } from './helpers'

let t: Awaited<ReturnType<typeof freshDb>>

const start = (user: string) => t.as(user, `select public.start_account('INR')`)
const category = async (user: string, name = 'Shoes') =>
  (await t.as(user, `select * from categories where name = $1`, [name]))[0]
const spend = async (user: string, amount = 100) =>
  (await t.as(user, `insert into expenses (category_id, amount, spent_on)
     values ($1, $2, '2026-12-01') returning *`, [(await category(user)).id, amount]))[0]

beforeEach(async () => {
  t = await freshDb()
  await start(ALICE)
  await start(BOB)
})

describe('one person cannot reach another', () => {
  it('sees only their own rows', async () => {
    const mine = await spend(ALICE)
    await spend(BOB)
    expect((await t.as(ALICE, 'select id from expenses')).map((r) => r.id)).toEqual([mine.id])
    for (const table of ['groups', 'categories', 'profiles'])
      expect((await t.as(ALICE, `select distinct user_id from ${table}`))).toEqual([{ user_id: ALICE }])
  })

  it('cannot change or delete another person’s rows', async () => {
    await spend(BOB)
    for (const [table, change] of [['expenses', 'amount = 1'], ['categories', `name = 'x'`], ['groups', `name = 'x'`]]) {
      expect(await t.as(ALICE, `update ${table} set ${change} where user_id = $1 returning *`, [BOB])).toEqual([])
      expect(await t.as(ALICE, `delete from ${table} where user_id = $1 returning *`, [BOB])).toEqual([])
    }
    expect(await t.as(BOB, 'select amount from expenses')).toEqual([{ amount: '100.00' }])
  })

  it('cannot create rows for someone else or hand rows over', async () => {
    const bobs = await category(BOB)
    await expect(t.as(ALICE, `insert into expenses (user_id, category_id, amount, spent_on)
      values ($1, $2, 5, '2026-12-01')`, [BOB, bobs.id])).rejects.toThrow(/row-level security/)
    await spend(ALICE)
    await expect(t.as(ALICE, `update expenses set user_id = $1`, [BOB])).rejects.toThrow()
  })

  it('cannot use another person’s category or group', async () => {
    const bobs = await category(BOB)
    await expect(t.as(ALICE, `insert into expenses (category_id, amount, spent_on)
      values ($1, 5, '2026-12-01')`, [bobs.id])).rejects.toThrow(/foreign key/)
    await expect(t.as(ALICE, `insert into categories (group_id, name) values ($1, 'New')`,
      [bobs.group_id])).rejects.toThrow(/foreign key/)
  })

  it('gives nothing to someone who is not logged in', async () => {
    for (const table of ['expenses', 'categories', 'groups', 'profiles', 'invites'])
      await expect(t.asAnon(`select * from ${table}`)).rejects.toThrow(/permission denied/)
    for (const call of [`my_account()`, `start_account('INR')`, `list_friends()`, `check_invite('{}')`])
      await expect(t.asAnon(`select public.${call}`)).rejects.toThrow(/permission denied/)
    expect(await t.asAnon('select public.ping() as ok')).toEqual([{ ok: 1 }])
  })
})

describe('invites', () => {
  const hook = async (email: string, provider = 'email') =>
    (await t.asAuthServer(`select public.check_invite($1::jsonb) as r`, [{ user: { email, app_metadata: { provider } } }]))[0].r

  it('accepts only invited emails, in any letter case, and only by emailed code or Google', async () => {
    expect((await hook('nobody@example.com')).error.http_code).toBe(403)
    expect(await hook('ALICE@example.com')).toEqual({})
    expect(await hook('alice@example.com', 'google')).toEqual({})
    expect((await hook('alice@example.com', 'github')).error.http_code).toBe(403)
    const noEmail = (await t.asAuthServer(`select public.check_invite('{}') as r`))[0].r
    expect(noEmail.error.http_code).toBe(403)
  })

  it('opens nothing to a password login, because anyone can set one on an invited address', async () => {
    expect((await t.asWithPassword(ALICE, 'select public.my_account() as a'))[0].a)
      .toEqual({ invited: false, admin: false, currency: null })
    expect(await t.asWithPassword(ALICE, 'select * from categories')).toEqual([])
    expect(await t.asWithPassword(ADMIN, 'select * from invites')).toEqual([])
    await expect(t.asWithPassword(ADMIN, 'select * from public.list_friends()')).rejects.toThrow(/admin only/)
  })

  it('gives an uninvited login nothing', async () => {
    expect((await t.as(STRANGER, 'select public.my_account() as a'))[0].a)
      .toEqual({ invited: false, admin: false, currency: null })
    await expect(start(STRANGER)).rejects.toThrow(/row-level security/)
  })

  it('blocks a removed friend at once and restores their data when invited again', async () => {
    await spend(BOB)
    await t.as(ADMIN, `delete from invites where email = 'bob@example.com'`)
    expect(await t.as(BOB, 'select * from expenses')).toEqual([])
    expect((await t.as(BOB, 'select public.my_account() as a'))[0].a.currency).toBeNull()
    await expect(t.as(BOB, `insert into groups (name) values ('x')`)).rejects.toThrow(/row-level security/)
    await t.as(ADMIN, `insert into invites (email) values ('bob@example.com')`)
    expect(await t.as(BOB, 'select * from expenses')).toHaveLength(1)
  })

  it('lets only the admin see or change the list', async () => {
    expect(await t.as(ALICE, 'select * from invites')).toEqual([])
    await expect(t.as(ALICE, `insert into invites (email) values ('x@example.com')`)).rejects.toThrow(/row-level security/)
    expect(await t.as(ALICE, `delete from invites returning *`)).toEqual([])
    await expect(t.as(ALICE, 'select * from public.list_friends()')).rejects.toThrow(/admin only/)
    await expect(t.as(ALICE, `update invites set is_admin = true`)).rejects.toThrow(/permission denied/)
  })

  it('shows the admin who has joined', async () => {
    await start(ADMIN)
    await t.as(ADMIN, `insert into invites (email) values ('new@example.com')`)
    expect(await t.as(ADMIN, 'select * from public.list_friends()')).toEqual([
      { email: 'admin@example.com', is_admin: true, joined: true },
      { email: 'alice@example.com', is_admin: false, joined: true },
      { email: 'bob@example.com', is_admin: false, joined: true },
      { email: 'new@example.com', is_admin: false, joined: false },
    ])
  })

  it('keeps the admin out of friends’ expenses and in charge of the list', async () => {
    await spend(ALICE)
    expect(await t.as(ADMIN, 'select * from expenses')).toEqual([])
    expect(await t.as(ADMIN, `delete from invites where is_admin returning *`)).toEqual([])
    await expect(t.as(ADMIN, `insert into invites (email, is_admin) values ('x@example.com', true)`))
      .rejects.toThrow(/row-level security/)
  })
})

describe('data rules', () => {
  it('copies the predefined list once', async () => {
    await start(ALICE)
    expect(await t.as(ALICE, `select g.name, g.now_and_then, count(*)::int as n from groups g
      join categories c on c.group_id = g.id group by g.id order by g.position`)).toEqual([
      { name: 'Essentials', now_and_then: false, n: 6 },
      { name: 'Lifestyle', now_and_then: false, n: 3 },
      { name: 'Occasional', now_and_then: true, n: 8 },
    ])
  })

  it('gives Food to people who started before it existed, once, unless they already have one', async () => {
    await start(ALICE)
    await start(BOB)
    await t.as(ALICE, `delete from categories where name = 'Food'`)
    await t.as(BOB, `update categories set name = 'food', group_id = (select id from groups where name = 'Lifestyle')
      where name = 'Food'`)
    const upgrade = readFileSync(new URL('../supabase/migrations/0003_food_category.sql', import.meta.url), 'utf8')
    await t.db.exec(upgrade)
    await t.db.exec(upgrade)
    const food = (user: string) => t.as(user, `select c.name, g.name as "group" from categories c
      join groups g on g.id = c.group_id where lower(c.name) = 'food'`)
    expect(await food(ALICE)).toEqual([{ name: 'Food', group: 'Essentials' }])
    expect(await food(BOB)).toEqual([{ name: 'food', group: 'Lifestyle' }])
  })

  it('refuses bad amounts, future dates and repeated names', async () => {
    await expect(spend(ALICE, 0)).rejects.toThrow(/check constraint/)
    await expect(spend(ALICE, -5)).rejects.toThrow(/check constraint/)
    await expect(t.as(ALICE, `insert into expenses (category_id, amount, spent_on)
      values ($1, 5, current_date + 2)`, [(await category(ALICE)).id])).rejects.toThrow(/check constraint/)
    await expect(t.as(ALICE, `insert into groups (name) values (' essentials ')`)).rejects.toThrow(/unique/)
    const { group_id } = await category(ALICE)
    await expect(t.as(ALICE, `insert into categories (group_id, name) values ($1, 'SHOES')`, [group_id]))
      .rejects.toThrow(/unique/)
  })

  it('keeps a group that still has categories', async () => {
    await expect(t.as(ALICE, `delete from groups where name = 'Lifestyle'`)).rejects.toThrow(/foreign key/)
    await t.as(ALICE, `insert into groups (name) values ('Travel')`)
    expect(await t.as(ALICE, `delete from groups where name = 'Travel' returning name`)).toEqual([{ name: 'Travel' }])
  })

  it('erases everything when a user is deleted', async () => {
    await spend(BOB)
    await t.db.query('delete from auth.users where id = $1', [BOB])
    for (const table of ['expenses', 'categories', 'groups', 'profiles'])
      expect((await t.db.query(`select 1 from ${table} where user_id = $1`, [BOB])).rows).toEqual([])
  })
})
