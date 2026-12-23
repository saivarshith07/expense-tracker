import { useCallback, useEffect, useState } from 'react'
import type { Backend } from '../data/store.ts'
import type { Ledger } from '../domain/types.ts'

export type Start =
  | { step: 'loading' }
  | { step: 'logged-out' }
  | { step: 'not-invited' }
  | { step: 'welcome' }
  | { step: 'failed'; error: unknown }
  | { step: 'ready'; userId: string; admin: boolean; currency: string; ledger: Ledger }

/** Works out which screen to open with: login, invite-only, first visit or the app. */
export function useStart({ session, store }: Backend): { start: Start; reload: () => void } {
  const [userId, setUserId] = useState<string | null | undefined>(undefined)
  const [attempt, setAttempt] = useState(0)
  const [start, setStart] = useState<Start>({ step: 'loading' })

  useEffect(() => session.watch(setUserId), [session])

  useEffect(() => {
    if (userId === undefined) return
    if (userId === null) { setStart({ step: 'logged-out' }); return }
    let stopped = false
    async function load(id: string): Promise<Start> {
      const { invited, admin, currency } = await store.account()
      if (!invited) return { step: 'not-invited' }
      if (!currency) return { step: 'welcome' }
      return { step: 'ready', userId: id, admin, currency, ledger: await store.loadLedger() }
    }
    setStart({ step: 'loading' })
    load(userId)
      .catch((error: unknown): Start => ({ step: 'failed', error }))
      .then((next) => { if (!stopped) setStart(next) })
    return () => { stopped = true }
  }, [store, userId, attempt])

  return { start, reload: useCallback(() => setAttempt((n) => n + 1), []) }
}
