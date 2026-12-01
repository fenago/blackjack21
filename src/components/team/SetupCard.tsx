import { Settings2, TriangleAlert } from 'lucide-react'
import { Button } from '@/components/ui/button'
import type { StatusResponse } from '@/ui/team/types'

export const SETUP_DOC_PATH = 'docs/ops/team-console-setup.md'

/** Shown when the backend is not configured (missing env vars) or the agents are not created yet. */
export function SetupCard({
  status,
  busy,
  error,
  onSetup,
}: {
  status: StatusResponse
  busy: boolean
  error: string | null
  onSetup: () => void
}) {
  if (!status.configured) {
    return (
      <section className="glass-1 glass-flat flex flex-col gap-3 border-warning p-4" aria-labelledby="team-setup-title" data-testid="team-setup">
        <h2 id="team-setup-title" className="flex items-center gap-2 text-headline">
          <TriangleAlert aria-hidden className="size-5 text-warning" />
          The team isn't configured yet
        </h2>
        <p className="text-callout font-normal">Add these environment variables in Netlify (Site configuration → Environment variables), then redeploy:</p>
        <ul className="flex flex-wrap gap-2">
          {(status.missing.length ? status.missing : ['(the server did not say which)']).map((m) => (
            <li key={m}>
              <code className="md-code-inline text-callout">{m}</code>
            </li>
          ))}
        </ul>
        <p className="text-callout font-normal text-fg-muted">
          Step-by-step guide in the repository: <code className="md-code-inline">{SETUP_DOC_PATH}</code>
        </p>
      </section>
    )
  }
  return (
    <section className="glass-1 glass-flat flex flex-col gap-3 p-4" aria-labelledby="team-setup-title" data-testid="team-setup" aria-busy={busy}>
      <h2 id="team-setup-title" className="flex items-center gap-2 text-headline">
        <Settings2 aria-hidden className="size-5 text-accent" />
        Set up the team
      </h2>
      <p className="text-callout font-normal">
        This creates the cloud workspace and the 11 agents (Ace and 10 specialists). Run it once; running it again updates them.
      </p>
      {busy && (
        <div className="flex flex-col gap-2" role="status">
          <div className="h-1.5 overflow-hidden rounded-full bg-border-subtle">
            <div className="h-full w-1/3 animate-pulse rounded-full bg-accent" />
          </div>
          <p className="text-callout text-fg-muted">Creating the environment and 11 agents. This can take a minute…</p>
        </div>
      )}
      {error && (
        <p role="alert" className="text-callout text-danger">
          {error}
        </p>
      )}
      <Button variant="primary" className="self-start" onClick={onSetup} disabled={busy}>
        {busy ? 'Setting up…' : error ? 'Try again' : 'Set up team'}
      </Button>
    </section>
  )
}
