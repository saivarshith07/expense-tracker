import { useState, type FormEvent } from 'react'
import type { Session } from '../../data/store.ts'
import { useSubmit } from '../../state/useSubmit.ts'
import { Field } from '../../ui/Field.tsx'
import { ErrorNote } from '../../ui/Message.tsx'

type Props = { session: Session; email: string; onBack: () => void }

export function CodeForm({ session, email, onBack }: Props) {
  const [code, setCode] = useState('')
  const [invalid, setInvalid] = useState<string>()
  const [resent, setResent] = useState(false)
  const { submit, pending, error } = useSubmit()

  async function logIn(event: FormEvent) {
    event.preventDefault()
    if (code.length < 6) { setInvalid('Enter the whole code from the email.'); return }
    setResent(false)
    // The app moves on by itself. It starts on the add page, whatever page was open at log out.
    if (await submit(() => session.logIn(email, code))) location.hash = '#/'
  }
  async function resend() {
    setResent(false)
    if (await submit(() => session.sendCode(email))) { setCode(''); setResent(true) }
  }

  return (
    <form onSubmit={logIn} noValidate>
      <p>Enter the code we emailed to <strong>{email}</strong>. If you can’t find it, check your spam folder.</p>
      <Field label="Code" error={invalid}>
        {(control) => (
          <input {...control} className="amount" inputMode="numeric" autoComplete="one-time-code" autoFocus value={code}
            onChange={(e) => { setCode(e.target.value.replace(/\D/g, '').slice(0, 10)); setInvalid(undefined) }} />
        )}
      </Field>
      <ErrorNote>{error}</ErrorNote>
      <p className="saved" role="status">{resent && 'New code sent.'}</p>
      <button className="primary" disabled={pending}>Log in</button>
      <div className="actions">
        <button type="button" className="quiet" disabled={pending} onClick={resend}>Send a new code</button>
        <button type="button" className="quiet" disabled={pending} onClick={onBack}>Change email</button>
      </div>
    </form>
  )
}
