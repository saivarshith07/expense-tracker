import { createContext, use, useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'

export type UndoOffer = { text: string; undo: () => Promise<unknown>; failed: boolean }

type UndoValue = {
  offer: UndoOffer | null
  /** Shows what was just done, with a way to take it back for a short while. */
  offerUndo: (text: string, undo: () => Promise<unknown>, failed?: boolean) => void
  dismiss: () => void
}

/** Long enough to read and react, short enough not to linger over the page. */
export const UNDO_FOR_MS = 8000

const UndoContext = createContext<UndoValue | null>(null)

export function useUndo(): UndoValue {
  const value = use(UndoContext)
  if (!value) throw new Error('useUndo needs an UndoProvider')
  return value
}

export function UndoProvider({ children }: { children: ReactNode }) {
  const [offer, setOffer] = useState<UndoOffer | null>(null)
  const dismiss = useCallback(() => setOffer(null), [])
  const offerUndo = useCallback<UndoValue['offerUndo']>((text, undo, failed = false) => setOffer({ text, undo, failed }), [])

  useEffect(() => {
    if (!offer) return
    // A newer offer has its own timer, so this one only ever clears itself.
    const timer = setTimeout(() => setOffer((current) => (current === offer ? null : current)), UNDO_FOR_MS)
    return () => clearTimeout(timer)
  }, [offer])

  const value = useMemo(() => ({ offer, offerUndo, dismiss }), [offer, offerUndo, dismiss])
  return <UndoContext value={value}>{children}</UndoContext>
}
