import { useState } from 'react'
import { sortedGroups } from '../../domain/summary.ts'
import { useLedger } from '../../state/LedgerContext.tsx'
import { Icon } from '../../ui/Icon.tsx'
import { CategoryRow } from './CategoryRow.tsx'
import { GroupForm } from './GroupForm.tsx'
import { GroupSection } from './GroupSection.tsx'

export function CategoriesScreen() {
  const { ledger, actions } = useLedger()
  const [adding, setAdding] = useState(false)
  const close = () => setAdding(false)
  const removed = ledger.categories.filter((c) => c.hidden)
  const nextPosition = Math.max(-1, ...ledger.groups.map((g) => g.position)) + 1

  return (
    <>
      <div className="row heading">
        <h1 className="grow">Groups and categories</h1>
        {!adding && (
          <button type="button" className="primary" onClick={() => setAdding(true)}><Icon name="plus" />New group</button>
        )}
      </div>
      {adding && (
        <GroupForm title="New group" saveLabel="Add group" onDone={close}
          onSave={(values) => actions.addGroup({ ...values, position: nextPosition })} />
      )}
      <div className="columns">
        {sortedGroups(ledger.groups).map((g) => <GroupSection key={g.id} group={g} />)}
      </div>
      {removed.length > 0 && (
        <section className="card group" aria-label="Removed">
          <h2>Removed</h2>
          <ul>{removed.map((c) => <CategoryRow key={c.id} category={c} />)}</ul>
        </section>
      )}
    </>
  )
}
