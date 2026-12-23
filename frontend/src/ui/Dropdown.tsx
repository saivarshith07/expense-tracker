import { useState, type CSSProperties, type ReactNode } from 'react'
import { Modal } from './Modal.tsx'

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
  const searchable = choices.length >= SEARCH_FROM
  // With a keyboard, typing is the quick way. On a phone its keyboard would cover the list.
  const typing = searchable && window.matchMedia?.('(pointer: fine)').matches
  return (
    <>
      <button type="button" {...control} className="dropdown" style={current?.style} data-empty={current ? undefined : ''}
        aria-haspopup="dialog" aria-label={`${label}: ${current?.label ?? placeholder}`} onClick={() => setOpen(true)}>
        {current?.icon}<span className="grow">{current?.label ?? placeholder}</span>
      </button>
      {open && (
        <Modal title={title} focus={typing ? 'field' : 'title'} onClose={() => setOpen(false)}>
          {(close) => (
            <Choices value={value} choices={choices} searchable={searchable} onPick={(picked) => { onChange(picked); close() }} />
          )}
        </Modal>
      )}
    </>
  )
}

type ChoicesProps = Pick<Props, 'value' | 'choices'> & { searchable: boolean; onPick: (value: string) => void }

function Choices({ value, choices, searchable, onPick }: ChoicesProps) {
  const [query, setQuery] = useState('')
  const wanted = query.trim().toLowerCase()
  const shown = choices.filter((c) => c.label.toLowerCase().includes(wanted))
  return (
    <>
      {searchable && (
        <input type="search" aria-label="Search" placeholder="Search" autoComplete="off" value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={(e) => { if (e.key === 'Enter' && shown[0]) onPick(shown[0].value) }} />
      )}
      <ul className="sheet-list">
        {shown.map((choice, index) => (
          <li key={choice.value}>
            {choice.section && choice.section !== shown[index - 1]?.section && <p className="menu-title">{choice.section}</p>}
            <button type="button" className="row" style={choice.style} aria-pressed={choice.value === value}
              onClick={() => onPick(choice.value)}>
              {choice.icon}<span className="grow">{choice.label}</span>
            </button>
          </li>
        ))}
        {shown.length === 0 && <li className="muted">{wanted ? `Nothing matches “${query.trim()}”.` : 'Nothing here yet.'}</li>}
      </ul>
    </>
  )
}
