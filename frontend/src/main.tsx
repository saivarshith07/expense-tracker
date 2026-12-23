import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { App } from './app/App.tsx'
import { ErrorBoundary } from './app/ErrorBoundary.tsx'
import { connect } from './data/backend.ts'
import '@fontsource-variable/figtree/index.css'
import './styles/index.css'
import { registerSW } from 'virtual:pwa-register'

// The app is kept on the device so it opens fast. This switches to a newly published
// version as soon as it has downloaded, instead of only on the visit after.
registerSW({ immediate: true })

const root = createRoot(document.getElementById('root')!)

try {
  const backend = await connect()
  root.render(<StrictMode><ErrorBoundary><App backend={backend} /></ErrorBoundary></StrictMode>)
} catch (error) {
  console.error(error)
  root.render(<main className="gate"><h1>Not set up yet</h1><p>This copy of the app isn’t connected to its database.</p></main>)
}
