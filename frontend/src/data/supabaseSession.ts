import type { SupabaseClient } from '@supabase/supabase-js'
import { StoreError } from './errors.ts'
import type { Session } from './store.ts'

export function createSupabaseSession(db: SupabaseClient, homeUrl: string): Session {
  return {
    watch(callback) {
      const { data } = db.auth.onAuthStateChange((_event, session) => callback(session?.user.id ?? null))
      return () => data.subscription.unsubscribe()
    },
    async logIn() {
      const { error } = await db.auth.signInWithOAuth({
        provider: 'google',
        // Lets people with several Google accounts pick the invited one.
        options: { redirectTo: homeUrl, queryParams: { prompt: 'select_account' } },
      })
      if (error) throw new StoreError('unknown', error)
    },
    async logOut() {
      // Only this device; the person stays logged in on their others.
      const { error } = await db.auth.signOut({ scope: 'local' })
      if (error) throw new StoreError('unknown', error)
    },
  }
}
