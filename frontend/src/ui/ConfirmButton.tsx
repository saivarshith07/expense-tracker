import { useState } from 'react'

type Props = { label: string; question: string; confirm: string; pending?: boolean; onConfirm: () => void }

/** Asks once, in place, before doing something that can't simply be undone. */
export function ConfirmButton({ label, question, confirm, pending, onConfirm }: Props) {
  const [asking, setAsking] = useState(false)
  if (!asking)
    return <button type="button" className="quiet danger" onClick={() => setAsking(true)}>{label}</button>
  return (
    <div className="confirm" role="group" aria-label={question}>
      <p>{question}</p>
      <button type="button" className="danger solid" autoFocus disabled={pending} onClick={onConfirm}>{confirm}</button>
      <button type="button" className="quiet" onClick={() => setAsking(false)}>Keep</button>
    </div>
  )
}
