import type { ReactNode } from 'react'

/** A failed action. Read out as soon as it appears. */
export const ErrorNote = ({ children }: { children: ReactNode }) =>
  children ? <p className="error note" role="alert">{children}</p> : null

export function EmptyState({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="empty">
      <h2>{title}</h2>
      {children}
    </div>
  )
}
