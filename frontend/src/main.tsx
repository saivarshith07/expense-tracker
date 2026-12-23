import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { App } from './app/App.tsx'
import { ErrorBoundary } from './app/ErrorBoundary.tsx'
import { connect } from './data/backend.ts'
import { takeLoginProblem } from './features/login/loginProblem.ts'
import './styles/index.css'

const root = createRoot(document.getElementById('root')!)
const loginProblem = takeLoginProblem(new URL(location.href), (url) => history.replaceState(null, '', url))

try {
  const backend = await connect(location.origin + location.pathname)
  root.render(<StrictMode><ErrorBoundary><App backend={backend} loginProblem={loginProblem} /></ErrorBoundary></StrictMode>)
} catch (error) {
  console.error(error)
  root.render(<main className="gate"><h1>Not set up yet</h1><p>This copy of the app isn’t connected to its database.</p></main>)
}
