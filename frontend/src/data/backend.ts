import type { Backend } from './store.ts'

const { MODE, VITE_SUPABASE_URL: url, VITE_SUPABASE_KEY: key } = import.meta.env

/** Picks the real backend, or the demo one for `npm run demo`. */
export async function connect(homeUrl: string): Promise<Backend> {
  if (MODE === 'demo') return (await import('./demoStore.ts')).createDemoBackend()
  if (!url || !key) throw new Error('Set VITE_SUPABASE_URL and VITE_SUPABASE_KEY. See README.md.')
  const [{ createClient }, { createSupabaseStore }, { createSupabaseSession }] = await Promise.all([
    import('@supabase/supabase-js'), import('./supabaseStore.ts'), import('./supabaseSession.ts'),
  ])
  const db = createClient(url, key, { auth: { flowType: 'pkce' } })
  return { store: createSupabaseStore(db), session: createSupabaseSession(db, homeUrl) }
}
