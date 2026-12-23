export type ErrorKind = 'offline' | 'duplicate' | 'in-use' | 'denied' | 'missing' | 'unknown'

export class StoreError extends Error {
  readonly kind: ErrorKind
  constructor(kind: ErrorKind, cause?: unknown) {
    super(kind, { cause })
    this.name = 'StoreError'
    this.kind = kind
  }
}

const MESSAGES: Record<ErrorKind, string> = {
  offline: 'You seem to be offline. Check your connection and try again.',
  duplicate: 'That name is already in your list.',
  'in-use': 'Move its categories to another group first, including removed ones.',
  denied: 'You don’t have access to do that. Try logging in again.',
  missing: 'That no longer exists. It may have been deleted on another device.',
  unknown: 'Something went wrong. Please try again.',
}

/** What to tell the person. Raw errors never reach the screen. */
export const messageFor = (error: unknown): string =>
  MESSAGES[error instanceof StoreError ? error.kind : 'unknown']
