import { useState } from 'react'
import { Icon, type IconName } from './Icon.tsx'

type Props = {
  label: string
  icon?: IconName
  /** Shows the icon alone, with the label read out instead of shown. Needs `icon`. */
  iconOnly?: boolean
  question: string
  confirm: string
  pending?: boolean
  onConfirm: () => void
}

/** Asks once, in place, before doing something that removes data. */
export function ConfirmButton({ label, icon, iconOnly, question, confirm, pending, onConfirm }: Props) {
  const [asking, setAsking] = useState(false)
  if (!asking)
    return iconOnly && icon
      ? <button type="button" className="icon-button danger" aria-label={label} onClick={() => setAsking(true)}><Icon name={icon} /></button>
      : <button type="button" className="quiet danger" onClick={() => setAsking(true)}>{icon && <Icon name={icon} />}{label}</button>
  return (
    <div className="confirm" role="group" aria-label={question}>
      <p>{question}</p>
      <button type="button" className="danger solid" autoFocus disabled={pending} onClick={onConfirm}>{confirm}</button>
      <button type="button" className="quiet" onClick={() => setAsking(false)}>Keep</button>
    </div>
  )
}
