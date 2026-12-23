export type ErrorKind = 'offline' | 'duplicate' | 'in-use' | 'denied' | 'missing' | 'unknown'
  | 'not-invited' | 'bad-code' | 'too-many' | 'email-failed'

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
  'not-invited': 'This app is invite-only. Ask the person who shared it to add your email.',
  'bad-code': 'That code is wrong or too old. Use the newest email, or send a new code.',
  'email-failed': 'The login email couldn’t be sent. Your email is fine: the app’s email settings need fixing by whoever runs it.',
  'too-many': 'Too many tries. Wait a minute, then try again.',
  unknown: 'Something went wrong. Please try again.',
}

/** What to tell the person. Raw errors never reach the screen. */
export const messageFor = (error: unknown): string =>
  MESSAGES[error instanceof StoreError ? error.kind : 'unknown']
