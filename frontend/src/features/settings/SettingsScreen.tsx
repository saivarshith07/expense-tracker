import { Link } from 'react-router'
import type { Session } from '../../data/store.ts'
import { toCsv } from '../../domain/csv.ts'
import { todayISO } from '../../domain/dates.ts'
import { useLedger } from '../../state/LedgerContext.tsx'
import { useSubmit } from '../../state/useSubmit.ts'
import { Field } from '../../ui/Field.tsx'
import { Icon } from '../../ui/Icon.tsx'
import { ErrorNote } from '../../ui/Message.tsx'
import { AppearanceSetting } from './AppearanceSetting.tsx'
import { CurrencySelect } from './CurrencySelect.tsx'
import { downloadText } from './download.ts'

export function SettingsScreen({ session, admin }: { session: Session; admin: boolean }) {
  const { ledger, currency, actions } = useLedger()
  const { submit, pending, error } = useSubmit()
  return (
    <>
      <h1>Settings</h1>
      <section className="card padded">
        <Field label="Currency">
          {(control) => (
            <CurrencySelect {...control} value={currency} disabled={pending}
              onChange={(next) => submit(() => actions.setCurrency(next))} />
          )}
        </Field>
        <p className="muted">Changes the symbol only. Amounts are not converted.</p>
      </section>
      <AppearanceSetting />
      <ul className="rows">
        {admin && (
          <li>
            <Link className="row" to="/friends">
              <Icon name="friends" /><span className="grow">Friends<small>Invite or remove people</small></span><Icon name="right" />
            </Link>
          </li>
        )}
        <li>
          <button type="button" className="row"
            onClick={() => downloadText(`expenses-${todayISO()}.csv`, toCsv(ledger, currency))}>
            <Icon name="download" />
            <span className="grow">Download my expenses<small>There is no automatic backup, so keep a copy</small></span>
          </button>
        </li>
        <li>
          <button type="button" className="row" disabled={pending} onClick={() => submit(session.logOut)}>
            <Icon name="logout" /><span className="grow">Log out</span>
          </button>
        </li>
      </ul>
      <ErrorNote>{error}</ErrorNote>
    </>
  )
}
