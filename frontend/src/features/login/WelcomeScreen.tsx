import { useState, type FormEvent } from 'react'
import type { Store } from '../../data/store.ts'
import { CURRENCIES } from '../../domain/money.ts'
import { useSubmit } from '../../state/useSubmit.ts'
import { CurrencySelect } from '../settings/CurrencySelect.tsx'
import { Field } from '../../ui/Field.tsx'
import { ErrorNote } from '../../ui/Message.tsx'

export function WelcomeScreen({ store, onDone }: { store: Store; onDone: () => void }) {
  const [currency, setCurrency] = useState<string>(CURRENCIES[0])
  const { submit, pending, error } = useSubmit()

  async function start(event: FormEvent) {
    event.preventDefault()
    if (await submit(() => store.startAccount(currency))) {
      location.hash = '#/add'
      onDone()
    }
  }
  return (
    <main className="gate">
      <h1>Welcome</h1>
      <p>Which currency do you spend in?</p>
      <form onSubmit={start}>
        <Field label="Currency">
          {(control) => <CurrencySelect {...control} value={currency} onChange={setCurrency} />}
        </Field>
        <button className="primary" disabled={pending}>Continue</button>
        <ErrorNote>{error}</ErrorNote>
      </form>
    </main>
  )
}
