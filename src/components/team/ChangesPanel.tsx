import * as DialogPrimitive from '@radix-ui/react-dialog'
import { ExternalLink, GitBranch, GitCompare, RefreshCw, Rocket } from 'lucide-react'
import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { safeHref } from '@/ui/team/markdown'
import type { BranchInfo } from '@/ui/team/types'

const BLURB = 'Branches the agents pushed. Each gets a Deploy Preview on Netlify; publishing updates the live site.'

export interface BranchesState {
  branches: BranchInfo[]
  loading: boolean
  error: string | null
  loaded: boolean
}

/** Centered confirm dialog (Radix: focus trap, Esc, focus returns to the Publish button). */
function PublishDialog({
  branch,
  busy,
  onCancel,
  onConfirm,
}: {
  branch: string | null
  busy: boolean
  onCancel: () => void
  onConfirm: () => void
}) {
  return (
    <DialogPrimitive.Root open={branch !== null} onOpenChange={(o) => !o && !busy && onCancel()}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className="scrim fixed inset-0 z-50 duration-(--motion-dur-base) data-[state=open]:animate-in data-[state=open]:fade-in-0" />
        <DialogPrimitive.Content
          className="glass-3 fixed top-1/2 left-1/2 z-50 flex w-[calc(100%-2rem)] max-w-[440px] -translate-x-1/2 -translate-y-1/2 flex-col gap-4 p-6 outline-none duration-(--motion-dur-base) data-[state=open]:animate-in data-[state=open]:fade-in-0"
          data-testid="publish-dialog"
        >
          <DialogPrimitive.Title className="text-title-2">Publish to the live site?</DialogPrimitive.Title>
          <DialogPrimitive.Description className="text-body">
            This merges <code className="md-code-inline break-all">{branch}</code> into main and updates the live site.
          </DialogPrimitive.Description>
          <div className="flex flex-wrap justify-end gap-2">
            <DialogPrimitive.Close asChild>
              <Button variant="ghost" disabled={busy}>
                Cancel
              </Button>
            </DialogPrimitive.Close>
            <Button variant="primary" onClick={onConfirm} disabled={busy}>
              <Rocket aria-hidden className="size-4" />
              {busy ? 'Publishing…' : 'Publish'}
            </Button>
          </div>
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  )
}

function BranchCard({ b, onPublish, highlight }: { b: BranchInfo; onPublish: () => void; highlight: boolean }) {
  const preview = safeHref(b.previewUrl ?? '')
  const diff = safeHref(b.compareUrl ?? '')
  return (
    <li className={cn('flex flex-col gap-2 rounded-md border p-3', highlight ? 'border-accent' : 'border-border-subtle')}>
      <p className="flex min-w-0 items-center gap-2">
        <GitBranch aria-hidden className="size-4 shrink-0 text-fg-muted" />
        <code className="min-w-0 truncate font-mono text-callout" title={b.name}>
          {b.name}
        </code>
      </p>
      <p className="text-footnote text-fg-muted">
        {b.aheadBy} {b.aheadBy === 1 ? 'commit' : 'commits'} ahead of main · <span className="font-mono">{b.sha.slice(0, 7)}</span>
        {highlight && <span className="font-semibold text-fg"> · this conversation</span>}
      </p>
      <div className="flex flex-wrap gap-1.5">
        {preview ? (
          <Button asChild variant="glass" size="sm">
            <a href={preview} target="_blank" rel="noopener noreferrer">
              <ExternalLink aria-hidden className="size-4" />
              View preview<span className="sr-only"> of {b.name} (opens in a new tab)</span>
            </a>
          </Button>
        ) : (
          <span className="inline-flex h-9 items-center px-2 text-footnote text-fg-muted">No preview (branch deploys off)</span>
        )}
        {diff && (
          <Button asChild variant="glass" size="sm">
            <a href={diff} target="_blank" rel="noopener noreferrer">
              <GitCompare aria-hidden className="size-4" />
              View diff<span className="sr-only"> of {b.name} (opens in a new tab)</span>
            </a>
          </Button>
        )}
        <Button variant="primary" size="sm" onClick={onPublish} aria-label={`Publish ${b.name} to the live site`}>
          <Rocket aria-hidden className="size-4" />
          Publish to live site
        </Button>
      </div>
    </li>
  )
}

/** Right panel: agent/* branches with preview, diff and publish. */
export function ChangesPanel({
  state,
  currentBranch,
  onRefresh,
  onPublish,
  showHeading = true,
}: {
  state: BranchesState
  currentBranch?: string
  onRefresh: () => void
  onPublish: (branch: string) => Promise<void>
  showHeading?: boolean
}) {
  const [confirming, setConfirming] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const { branches, loading, error, loaded } = state
  return (
    <section className="flex min-h-0 flex-col gap-3" aria-labelledby={showHeading ? 'changes-title' : undefined} aria-label={showHeading ? undefined : 'Changes'} data-testid="changes-panel">
      <div className={cn('flex justify-between gap-2', showHeading ? 'items-center' : 'items-start')}>
        {showHeading ? (
          <h2 id="changes-title" className="text-headline">
            Changes
          </h2>
        ) : (
          <p className="text-callout font-normal text-fg-muted">{BLURB}</p>
        )}
        <Button variant="ghost" size="sm" className="shrink-0" onClick={onRefresh} disabled={loading} aria-label="Refresh changes">
          <RefreshCw aria-hidden className={cn('size-4', loading && 'animate-spin')} />
          <span className="hidden sm:inline lg:hidden xl:inline">Refresh</span>
        </Button>
      </div>
      {showHeading && <p className="text-callout font-normal text-fg-muted">{BLURB}</p>}
      {error && (
        <p role="alert" className="rounded-md bg-border-subtle px-3 py-2 text-callout">
          {error}
        </p>
      )}
      {!loaded && loading ? (
        <div className="flex flex-col gap-2" aria-busy="true">
          <div className="skeleton h-24" />
          <div className="skeleton h-24" />
        </div>
      ) : branches.length === 0 && !error ? (
        <p className="rounded-md border border-dashed border-border-strong px-3 py-6 text-center text-callout text-fg-muted">
          No agent changes yet. When an agent pushes a branch, it shows up here.
        </p>
      ) : (
        <ul className="-mx-1 flex min-h-0 flex-col gap-2 overflow-y-auto px-1 pb-1">
          {branches.map((b) => (
            <BranchCard key={b.name} b={b} highlight={b.name === currentBranch} onPublish={() => setConfirming(b.name)} />
          ))}
        </ul>
      )}
      <PublishDialog
        branch={confirming}
        busy={busy}
        onCancel={() => setConfirming(null)}
        onConfirm={async () => {
          if (!confirming) return
          setBusy(true)
          try {
            await onPublish(confirming)
          } finally {
            setBusy(false)
            setConfirming(null)
          }
        }}
      />
    </section>
  )
}
