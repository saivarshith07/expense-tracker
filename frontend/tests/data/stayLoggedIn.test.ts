import { expect, it, vi } from 'vitest'

const answer = { access_token: 'a.b.c', refresh_token: 'r', expires_in: 3600, token_type: 'bearer', user: { id: 'me' } }

/** Starts the app's real connection afresh, as opening the site again does. */
async function openSite() {
  vi.resetModules()
  const { session } = await (await import('../../src/data/backend.ts')).connect()
  const whoIsLoggedIn = () => new Promise((resolve) => { const stop = session.watch((id) => { resolve(id); queueMicrotask(() => stop()) }) })
  return { session, whoIsLoggedIn }
}

it('keeps the person logged in on this device until they log out', async () => {
  vi.stubEnv('VITE_SUPABASE_URL', 'https://example.supabase.co')
  vi.stubEnv('VITE_SUPABASE_KEY', 'public-key')
  vi.stubGlobal('fetch', vi.fn(async () => Response.json(answer)))
  try {
    const first = await openSite()
    expect(await first.whoIsLoggedIn()).toBeNull()
    await first.session.logIn('me@example.com', '123456')

    const later = await openSite()
    expect(await later.whoIsLoggedIn()).toBe('me')
    await later.session.logOut()
    expect(await (await openSite()).whoIsLoggedIn()).toBeNull()
  } finally {
    vi.unstubAllEnvs()
    vi.unstubAllGlobals()
    localStorage.clear()
  }
})
