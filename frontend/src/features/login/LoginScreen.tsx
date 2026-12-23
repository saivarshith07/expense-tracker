import { useState, type FormEvent } from 'react'
import { messageFor, StoreError } from '../../data/errors.ts'
import type { Session } from '../../data/store.ts'
import { readEmail } from '../../domain/email.ts'
import { useSubmit } from '../../state/useSubmit.ts'
import { Field } from '../../ui/Field.tsx'
import { ErrorNote } from '../../ui/Message.tsx'
import { CodeForm } from './CodeForm.tsx'

/** Two steps: the person's email, then the code sent to it. */
export function LoginScreen({ session }: { session: Session }) {
  const [email, setEmail] = useState('')
  const [invalid, setInvalid] = useState<string>()
  const [sentTo, setSentTo] = useState<string | null>(null)
  const { submit, pending, error } = useSubmit()

  /** Runs `next` with the address, or says what is wrong with it. */
  function withEmail(next: (address: string) => void) {
    const address = readEmail(email)
    if (address) next(address)
    else setInvalid('Enter your full email address.')
  }
  function send(event: FormEvent) {
    event.preventDefault()
    withEmail(async (address) => {
      if (await submit(() => session.sendCode(address))) setSentTo(address)
    })
  }

  return (
    <main className="gate">
      <h1>Expenses</h1>
      {sentTo ? <CodeForm session={session} email={sentTo} onBack={() => setSentTo(null)} /> : (
        <>
          <p>See where your money goes, month by month.</p>
          <form onSubmit={send} noValidate>
            <Field label="Your email" error={invalid}>
              {(control) => (
                <input {...control} type="email" autoComplete="email" value={email}
                  onChange={(e) => { setEmail(e.target.value); setInvalid(undefined) }} />
              )}
            </Field>
            <ErrorNote>{error}</ErrorNote>
            <button className="primary" disabled={pending}>{pending ? 'Sending…' : 'Email me a code'}</button>
            {/* For phones that reload the app while the person is in their mail. */}
            <button type="button" className="quiet" onClick={() => withEmail(setSentTo)}>I already have a code</button>
          </form>
        </>
      )}
      <p className="muted">Other people here can’t see your expenses. The person who runs the app can see its database.</p>
    </main>
  )
}

export function NotInvitedScreen({ session }: { session: Session }) {
  const { submit, pending, error } = useSubmit()
  return (
    <main className="gate">
      <h1>Not on the list</h1>
      <p>{messageFor(new StoreError('not-invited'))}</p>
      <button type="button" className="primary" disabled={pending} onClick={() => submit(session.logOut)}>
        Use another account
      </button>
      <ErrorNote>{error}</ErrorNote>
    </main>
  )
}
