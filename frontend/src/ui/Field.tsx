import { useId, type ReactNode } from 'react'

type ControlProps = { id: string; 'aria-invalid'?: true; 'aria-describedby'?: string }
type Props = { label: string; error?: string | undefined; children: (control: ControlProps) => ReactNode }

/** A label, its control and its error, tied together for screen readers. */
export function Field({ label, error, children }: Props) {
  const id = useId()
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      {children({ id, ...(error ? { 'aria-invalid': true, 'aria-describedby': `${id}-error` } : {}) })}
      {error && <p className="error" id={`${id}-error`}>{error}</p>}
    </div>
  )
}
