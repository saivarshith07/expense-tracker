import { useSubmit } from '../state/useSubmit.ts'
import { useUndo } from '../state/UndoContext.tsx'
import { Icon } from '../ui/Icon.tsx'

/** Says what was just removed and offers to bring it back. Always present, so screen readers hear it appear. */
export function UndoBar() {
  const { offer, offerUndo, dismiss } = useUndo()
  const { submit, pending } = useSubmit()

  async function undo() {
    if (!offer) return
    if (await submit(offer.undo)) dismiss()
    else offerUndo(offer.text, offer.undo, true) // Stays up, so it can be tried again.
  }
  return (
    <div className="undo-slot" role="status">
      {offer && (
        <div className="undo-bar">
          <span className="grow">{offer.failed ? 'Couldn’t bring it back. Check your connection and try again.' : offer.text}</span>
          <button type="button" className="undo" disabled={pending} onClick={undo}>Undo</button>
          <button type="button" className="icon-button" aria-label="Dismiss" onClick={dismiss}><Icon name="close" /></button>
        </div>
      )}
    </div>
  )
}
