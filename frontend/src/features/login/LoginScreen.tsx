import type { Session } from '../../data/store.ts'
import { useSubmit } from '../../state/useSubmit.ts'
import { ErrorNote } from '../../ui/Message.tsx'

export type LoginProblem = 'not-invited' | 'failed' | null

const NOT_INVITED = 'This app is invite-only. Ask the person who shared it to add your email.'

export function LoginScreen({ session, problem }: { session: Session; problem: LoginProblem }) {
  const { submit, pending, error } = useSubmit()
  return (
    <main className="gate">
      <h1>Expenses</h1>
      <p>See where your money goes, month by month.</p>
      {problem && (
        <ErrorNote>{problem === 'not-invited' ? NOT_INVITED : 'Logging in didn’t work. Please try again.'}</ErrorNote>
      )}
      <button type="button" className="primary" disabled={pending} onClick={() => submit(session.logIn)}>
        Sign in with Google
      </button>
      <ErrorNote>{error}</ErrorNote>
      <p className="muted">Other people here can’t see your expenses. The person who runs the app can see its database.</p>
    </main>
  )
}

export function NotInvitedScreen({ session }: { session: Session }) {
  const { submit, pending, error } = useSubmit()
  return (
    <main className="gate">
      <h1>Not on the list</h1>
      <p>{NOT_INVITED}</p>
      <button type="button" className="primary" disabled={pending} onClick={() => submit(session.logOut)}>
        Use another account
      </button>
      <ErrorNote>{error}</ErrorNote>
    </main>
  )
}
