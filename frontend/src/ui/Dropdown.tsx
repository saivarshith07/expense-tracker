import { useEffect, useId, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { Icon } from './Icon.tsx'

export type Choice = { value: string; label: string; section?: string; icon?: ReactNode; style?: CSSProperties }

type Props = {
  control: { id: string; 'aria-invalid'?: true; 'aria-describedby'?: string }
  label: string
  /** The heading of the list, such as "Choose a category". */
  title: string
  value: string | null
  placeholder: string
  choices: Choice[]
  onChange: (value: string) => void
}

/** Shorter lists are quicker to scan than to search. */
const SEARCH_FROM = 8

/** A field that opens its choices in a sheet, with icons and a search. */
export function Dropdown({ control, label, title, value, placeholder, choices, onChange }: Props) {
  const [open, setOpen] = useState(false)
  const current = choices.find((c) => c.value === value)
  return (
    <>
      <button type="button" {...control} className="dropdown" style={current?.style} data-empty={current ? undefined : ''}
        aria-haspopup="dialog" aria-label={`${label}: ${current?.label ?? placeholder}`} onClick={() => setOpen(true)}>
        {current?.icon}<span className="grow">{current?.label ?? placeholder}</span>
      </button>
      {open && <Sheet title={title} value={value} choices={choices} onPick={onChange} onClose={() => setOpen(false)} />}
    </>
  )
}

type SheetProps = Pick<Props, 'title' | 'value' | 'choices'> & { onPick: (value: string) => void; onClose: () => void }

function Sheet({ title, value, choices, onPick, onClose }: SheetProps) {
  const dialog = useRef<HTMLDialogElement>(null)
  const heading = useRef<HTMLHeadingElement>(null)
  const search = useRef<HTMLInputElement>(null)
  const [query, setQuery] = useState('')
  const titleId = useId()

  useEffect(() => {
    dialog.current?.showModal()
    // With a keyboard, typing is the quick way. On a phone its keyboard would cover the list.
    const typing = window.matchMedia?.('(pointer: fine)').matches
    ;(typing && search.current ? search.current : heading.current)?.focus()
  }, [])

  const wanted = query.trim().toLowerCase()
  const shown = choices.filter((c) => c.label.toLowerCase().includes(wanted))
  // Closing the dialog itself gives the focus back to the field, then tells the parent.
  const close = () => dialog.current?.close()
  const pick = (choice: Choice) => { onPick(choice.value); close() }

  // Outside the page's own tree, so Enter in the search can't submit a form around the field.
  return createPortal(
    <dialog ref={dialog} className="sheet" aria-labelledby={titleId} onClose={onClose}
      onClick={(event) => { if (event.target === dialog.current) close() }}>
      <div className="sheet-body">
        <div className="sheet-head">
          <h2 id={titleId} ref={heading} tabIndex={-1}>{title}</h2>
          <button type="button" className="icon-button" aria-label="Close" onClick={close}><Icon name="close" /></button>
        </div>
        {choices.length >= SEARCH_FROM && (
          <input ref={search} type="search" aria-label="Search" placeholder="Search" autoComplete="off" value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter' && shown[0]) pick(shown[0]) }} />
        )}
        <ul className="sheet-list">
          {shown.map((choice, index) => (
            <li key={choice.value}>
              {choice.section && choice.section !== shown[index - 1]?.section && <p className="menu-title">{choice.section}</p>}
              <button type="button" className="row" style={choice.style} aria-pressed={choice.value === value} onClick={() => pick(choice)}>
                {choice.icon}<span className="grow">{choice.label}</span>
              </button>
            </li>
          ))}
          {shown.length === 0 && <li className="muted">{wanted ? `Nothing matches “${query.trim()}”.` : 'Nothing here yet.'}</li>}
        </ul>
      </div>
    </dialog>,
    document.body,
  )
}
