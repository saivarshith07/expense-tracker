import { HashRouter, Navigate, Route, Routes } from 'react-router'
import { messageFor } from '../data/errors.ts'
import type { Backend } from '../data/store.ts'
import { CategoriesScreen } from '../features/categories/CategoriesScreen.tsx'
import { AddScreen } from '../features/expenses/AddScreen.tsx'
import { EditScreen } from '../features/expenses/EditScreen.tsx'
import { FriendsScreen } from '../features/friends/FriendsScreen.tsx'
import { LoginScreen, NotInvitedScreen, type LoginProblem } from '../features/login/LoginScreen.tsx'
import { WelcomeScreen } from '../features/login/WelcomeScreen.tsx'
import { GroupScreen } from '../features/reports/GroupScreen.tsx'
import { MonthScreen } from '../features/reports/MonthScreen.tsx'
import { YearScreen } from '../features/reports/YearScreen.tsx'
import { SettingsScreen } from '../features/settings/SettingsScreen.tsx'
import { LedgerProvider } from '../state/LedgerContext.tsx'
import { useStart } from '../state/useStart.ts'
import { Layout } from './Layout.tsx'

type Props = { backend: Backend; loginProblem?: LoginProblem }

export function App({ backend, loginProblem = null }: Props) {
  const { store, session } = backend
  const { start, reload } = useStart(backend)
  switch (start.step) {
    case 'loading':
      return <main className="gate" aria-busy="true"><p role="status">Loading your expenses…</p></main>
    case 'logged-out': return <LoginScreen session={session} problem={loginProblem} />
    case 'not-invited': return <NotInvitedScreen session={session} />
    case 'welcome': return <WelcomeScreen store={store} onDone={reload} />
    case 'failed':
      return (
        <main className="gate">
          <h1>Couldn’t load your expenses</h1>
          <p>{messageFor(start.error)}</p>
          <button type="button" className="primary" onClick={reload}>Try again</button>
        </main>
      )
    case 'ready':
      return (
        <LedgerProvider key={start.userId} store={store} initial={start.ledger} initialCurrency={start.currency}>
          <HashRouter>
            <Routes>
              <Route element={<Layout />}>
                <Route index element={<MonthScreen />} />
                <Route path="month/:period" element={<MonthScreen />} />
                <Route path="year/:period?" element={<YearScreen />} />
                <Route path="group/:id/:period" element={<GroupScreen />} />
                <Route path="add" element={<AddScreen />} />
                <Route path="expense/:id" element={<EditScreen />} />
                <Route path="categories" element={<CategoriesScreen />} />
                <Route path="settings" element={<SettingsScreen session={session} admin={start.admin} />} />
                {start.admin && <Route path="friends" element={<FriendsScreen store={store} />} />}
                <Route path="*" element={<Navigate to="/" replace />} />
              </Route>
            </Routes>
          </HashRouter>
        </LedgerProvider>
      )
  }
}
