import { TriangleAlert } from 'lucide-react'
import { Component, type ErrorInfo, type ReactNode } from 'react'

/** Per-screen error boundary with a calm, non-red panel (states.md tone). */
export class ErrorBoundary extends Component<{ children: ReactNode; name: string }, { error: Error | null }> {
  state = { error: null as Error | null }
  static getDerivedStateFromError(error: Error) {
    return { error }
  }
  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error(`[${this.props.name}]`, error, info.componentStack)
  }
  render() {
    if (!this.state.error) return this.props.children
    return (
      <div className="glass-2 glass-flat mx-auto my-12 flex max-w-[520px] flex-col gap-3 p-6" role="alert">
        <TriangleAlert aria-hidden className="size-5 text-warning" />
        <p className="text-body">Something went wrong on this screen. Your other settings are safe.</p>
        <div>
          <button type="button" className="rounded-md bg-accent px-4 py-2 font-semibold text-accent-contrast" onClick={() => window.location.reload()}>
            Reload
          </button>
        </div>
        <details className="text-callout text-fg-muted">
          <summary>Details for bug reports</summary>
          <pre className="mt-2 overflow-x-auto rounded-md bg-surface p-2 font-mono text-footnote">{this.state.error.message}</pre>
        </details>
      </div>
    )
  }
}
