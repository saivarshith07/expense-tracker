import { useEffect, useId, useRef, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { Icon } from './Icon.tsx'

type Props = {
  title: string
  /** Where the focus starts: the first field, or only the title so a phone's keyboard stays down. */
  focus: 'field' | 'title'
  onClose: () => void
  children: (close: () => void) => ReactNode
}

/** A sheet over the page: from the bottom on a phone, in the middle on a wide screen. */
export function Modal({ title, focus, onClose, children }: Props) {
  const dialog = useRef<HTMLDialogElement>(null)
  const heading = useRef<HTMLHeadingElement>(null)
  const titleId = useId()

  useEffect(() => {
    dialog.current?.showModal()
    const field = focus === 'field' ? dialog.current?.querySelector<HTMLElement>('input, select, textarea') : null
    ;(field ?? heading.current)?.focus()
  }, [focus])

  // Closing the dialog itself gives the focus back to what opened it, then tells the parent.
  const close = () => dialog.current?.close()

  // Outside the page's own tree, so Enter inside can't submit a form around what opened it.
  return createPortal(
    <dialog ref={dialog} className="sheet" aria-labelledby={titleId} onClose={onClose}
      onClick={(event) => { if (event.target === dialog.current) close() }}>
      <div className="sheet-body">
        <div className="sheet-head">
          <h2 id={titleId} ref={heading} tabIndex={-1}>{title}</h2>
          <button type="button" className="icon-button" aria-label="Close" onClick={close}><Icon name="close" /></button>
        </div>
        {children(close)}
      </div>
    </dialog>,
    document.body,
  )
}
