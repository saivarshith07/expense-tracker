import { readdirSync, readFileSync } from 'node:fs'
import { PGlite } from '@electric-sql/pglite'

// The parts of Supabase the migration relies on, including its habit of
// granting everything to the API roles, so missing protection shows up here.
const SUPABASE_STANDIN = `
  create role anon; create role authenticated; create role supabase_auth_admin;
  create schema auth;
  create table auth.users (id uuid primary key, email text);
  create function auth.uid() returns uuid language sql stable
    as $$ select nullif(current_setting('test.user', true), '')::uuid $$;
  create function auth.jwt() returns jsonb language sql stable
    as $$ select jsonb_build_object('amr', jsonb_build_array(jsonb_build_object('method', current_setting('test.method', true)))) $$;
  grant usage on schema auth, public to anon, authenticated;
  alter default privileges in schema public grant all on tables to anon, authenticated;
  alter default privileges in schema public grant execute on functions to anon, authenticated;
`

export const ADMIN = '00000000-0000-0000-0000-00000000000a'
export const ALICE = '00000000-0000-0000-0000-000000000001'
export const BOB = '00000000-0000-0000-0000-000000000002'
export const STRANGER = '00000000-0000-0000-0000-000000000003'

type Row = Record<string, any>

export async function freshDb() {
  const db = new PGlite()
  await db.exec(SUPABASE_STANDIN)
  const folder = new URL('../supabase/migrations/', import.meta.url)
  for (const file of readdirSync(folder).sort()) await db.exec(readFileSync(new URL(file, folder), 'utf8'))
  await db.exec(`
    insert into auth.users values
      ('${ADMIN}', 'admin@example.com'), ('${ALICE}', 'Alice@Example.com'),
      ('${BOB}', 'bob@example.com'), ('${STRANGER}', 'stranger@example.com');
    insert into public.invites (email, is_admin) values
      ('admin@example.com', true), ('alice@example.com', false), ('bob@example.com', false);
  `)

  /** Runs one statement the way the API would: as a role, for one person. */
  async function as(role: string, user: string, sql: string, params: unknown[] = [], method = 'otp'): Promise<Row[]> {
    return db.transaction(async (tx) => {
      await tx.query(`select set_config('test.user', $1, true), set_config('test.method', $2, true)`, [user, method])
      await tx.exec(`set local role ${role}`)
      return (await tx.query<Row>(sql, params)).rows
    })
  }
  return {
    db,
    as: (user: string, sql: string, params?: unknown[]) => as('authenticated', user, sql, params),
    asWithPassword: (user: string, sql: string) => as('authenticated', user, sql, [], 'password'),
    asAnon: (sql: string) => as('anon', '', sql),
    asAuthServer: (sql: string, params?: unknown[]) => as('supabase_auth_admin', '', sql, params),
  }
}
