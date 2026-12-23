import { Component, type ErrorInfo, type ReactNode } from 'react'

/** The last resort if a screen breaks, instead of a blank page. */
export class ErrorBoundary extends Component<{ children: ReactNode }, { broken: boolean }> {
  override state = { broken: false }
  static getDerivedStateFromError() { return { broken: true } }
  override componentDidCatch(error: Error, info: ErrorInfo) { console.error(error, info.componentStack) }
  override render() {
    if (!this.state.broken) return this.props.children
    return (
      <main className="gate">
        <h1>Something broke</h1>
        <p>Your saved expenses are safe.</p>
        <button type="button" className="primary" onClick={() => location.reload()}>Reload</button>
      </main>
    )
  }
}
