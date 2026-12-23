import type { SupabaseClient } from '@supabase/supabase-js'
import { StoreError, type ErrorKind } from './errors.ts'
import type { Session } from './store.ts'

type AuthFailure = { message: string; status?: number | undefined; code?: string | undefined; name?: string }

const KIND_BY_CODE: Record<string, ErrorKind> = {
  otp_expired: 'bad-code', // Supabase's answer for a wrong code too.
  over_email_send_rate_limit: 'too-many',
  over_request_rate_limit: 'too-many',
}

function kindOf(error: AuthFailure): ErrorKind {
  if (error.name === 'AuthRetryableFetchError' && !error.status) return 'offline'
  if (error.message.includes('not_invited')) return 'not-invited' // From check_invite in the database.
  // Supabase's words when its mail server refuses, for example after the sender's password changed.
  if (error.message.startsWith('Error sending')) return 'email-failed'
  return KIND_BY_CODE[error.code ?? ''] ?? 'unknown'
}

async function run(request: Promise<{ error: AuthFailure | null }>): Promise<void> {
  const { error } = await request
  if (error) throw new StoreError(kindOf(error), error)
}

export function createSupabaseSession(db: SupabaseClient): Session {
  return {
    watch(callback) {
      const { data } = db.auth.onAuthStateChange((_event, session) => callback(session?.user.id ?? null))
      return () => data.subscription.unsubscribe()
    },
    sendCode: (email) => run(db.auth.signInWithOtp({ email })),
    logIn: (email, code) => run(db.auth.verifyOtp({ email, token: code, type: 'email' })),
    // Only this device; the person stays logged in on their others.
    logOut: () => run(db.auth.signOut({ scope: 'local' })),
  }
}
