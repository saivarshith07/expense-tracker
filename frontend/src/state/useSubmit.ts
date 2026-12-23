import { useCallback, useRef, useState } from 'react'
import { StoreError, messageFor } from '../data/errors.ts'

/** Runs one save at a time and turns a failure into a message to show. */
export function useSubmit() {
  const busy = useRef(false)
  const [pending, setPending] = useState(false)
  const [error, setError] = useState<string | null>(null)

  /** Resolves to true only if the work succeeded. */
  const submit = useCallback(async (work: () => Promise<unknown>): Promise<boolean> => {
    if (busy.current) return false
    busy.current = true
    setPending(true)
    setError(null)
    try {
      await work()
      return true
    } catch (cause) {
      if (!(cause instanceof StoreError) || cause.kind === 'unknown') console.error(cause)
      setError(messageFor(cause))
      return false
    } finally {
      busy.current = false
      setPending(false)
    }
  }, [])

  return { submit, pending, error }
}
