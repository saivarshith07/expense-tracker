import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { messageFor } from '../../data/errors.ts'
import type { Friend, Store } from '../../data/store.ts'
import { useSubmit } from '../../state/useSubmit.ts'
import { ConfirmButton } from '../../ui/ConfirmButton.tsx'
import { Field } from '../../ui/Field.tsx'
import { ErrorNote } from '../../ui/Message.tsx'

const looksLikeEmail = (text: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(text)

export function FriendsScreen({ store }: { store: Store }) {
  const [friends, setFriends] = useState<Friend[] | null>(null)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [email, setEmail] = useState('')
  const [invalid, setInvalid] = useState<string>()
  const { submit, pending, error } = useSubmit()

  const load = useCallback(async () => {
    try {
      setFriends(await store.listFriends())
      setLoadError(null)
    } catch (cause) {
      setLoadError(messageFor(cause))
    }
  }, [store])
  useEffect(() => { void load() }, [load])

  async function invite(event: FormEvent) {
    event.preventDefault()
    const address = email.trim().toLowerCase()
    if (!looksLikeEmail(address)) { setInvalid('Enter a full email address.'); return }
    if (friends?.some((f) => f.email === address)) { setInvalid('They are already invited.'); return }
    if (await submit(() => store.inviteFriend(address))) { setEmail(''); await load() }
  }
  async function remove(address: string) {
    if (await submit(() => store.removeFriend(address))) await load()
  }

  return (
    <>
      <h1>Friends</h1>
      <form className="card padded invite" onSubmit={invite} noValidate>
        <Field label="Their Google account email" error={invalid}>
          {(control) => (
            <input {...control} type="email" value={email} autoComplete="off"
              onChange={(e) => { setEmail(e.target.value); setInvalid(undefined) }} />
          )}
        </Field>
        <button className="primary" disabled={pending}>Invite</button>
        <ErrorNote>{error}</ErrorNote>
        <p className="muted">No message is sent. Share the app’s link with them yourself.</p>
      </form>
      {loadError && <ErrorNote>{loadError} <button type="button" onClick={load}>Try again</button></ErrorNote>}
      <ul className="rows">
        {friends?.map((f) => (
          <li key={f.email}>
            <div className="row">
              <span className="grow">{f.email}<small>{f.admin ? 'You, admin' : f.joined ? 'Joined' : 'Not joined yet'}</small></span>
              {!f.admin && (
                <ConfirmButton label="Remove" confirm="Remove" pending={pending} onConfirm={() => remove(f.email)}
                  question={`Remove ${f.email}? They lose access, but their expenses are kept.`} />
              )}
            </div>
          </li>
        ))}
      </ul>
    </>
  )
}
