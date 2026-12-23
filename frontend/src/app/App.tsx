import { HashRouter, Navigate, Route, Routes } from 'react-router'
import { messageFor } from '../data/errors.ts'
import type { Backend } from '../data/store.ts'
import { CategoriesScreen } from '../features/categories/CategoriesScreen.tsx'
import { HomeScreen } from '../features/expenses/HomeScreen.tsx'
import { EditScreen } from '../features/expenses/EditScreen.tsx'
import { FriendsScreen } from '../features/friends/FriendsScreen.tsx'
import { LoginScreen, NotInvitedScreen } from '../features/login/LoginScreen.tsx'
import { WelcomeScreen } from '../features/login/WelcomeScreen.tsx'
import { GroupScreen } from '../features/reports/GroupScreen.tsx'
import { MonthScreen } from '../features/reports/MonthScreen.tsx'
import { YearScreen } from '../features/reports/YearScreen.tsx'
import { InsightsScreen } from '../features/insights/InsightsScreen.tsx'
import { SearchScreen } from '../features/search/SearchScreen.tsx'
import { SettingsScreen } from '../features/settings/SettingsScreen.tsx'
import { LedgerProvider } from '../state/LedgerContext.tsx'
import { UndoProvider } from '../state/UndoContext.tsx'
import { useStart } from '../state/useStart.ts'
import { Layout } from './Layout.tsx'

export function App({ backend }: { backend: Backend }) {
  const { store, session } = backend
  const { start, reload } = useStart(backend)
  switch (start.step) {
    case 'loading':
      return <main className="gate" aria-busy="true"><p role="status">Loading your expenses…</p></main>
    case 'logged-out': return <LoginScreen session={session} />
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
          <UndoProvider>
          <HashRouter>
            <Routes>
              <Route element={<Layout admin={start.admin} session={session} />}>
                <Route index element={<HomeScreen />} />
                <Route path="month/:period?" element={<MonthScreen />} />
                <Route path="year/:period?" element={<YearScreen />} />
                <Route path="group/:id/:period" element={<GroupScreen />} />
                <Route path="expense/:id" element={<EditScreen />} />
                <Route path="insights/:view?/:at?" element={<InsightsScreen />} />
                <Route path="search" element={<SearchScreen />} />
                <Route path="categories" element={<CategoriesScreen />} />
                <Route path="settings" element={<SettingsScreen session={session} admin={start.admin} />} />
                {start.admin && <Route path="friends" element={<FriendsScreen store={store} />} />}
                <Route path="*" element={<Navigate to="/" replace />} />
              </Route>
            </Routes>
          </HashRouter>
          </UndoProvider>
        </LedgerProvider>
      )
  }
}
