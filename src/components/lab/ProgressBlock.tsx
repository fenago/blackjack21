import { Square } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Progress } from '@/components/ui/progress'
import type { SimProgress } from '@/ui/hooks/useSimulation'
import { fmtElapsed, fmtInt, fmtPct } from '@/ui/lib/format'
import { Swatch } from './Swatch'
import { seriesIndex } from './series'

/** Running state (MI-08 / MV-08): progress, elapsed, live average per strategy, Cancel. */
export function ProgressBlock({
  progress,
  strategyIds,
  names,
  onCancel,
}: {
  progress: SimProgress
  strategyIds: string[]
  names: Record<string, string>
  onCancel: () => void
}) {
  const pct = progress.total ? Math.floor((progress.done / progress.total) * 100) : 0
  return (
    <div className="flex flex-col gap-3" data-testid="progress-block">
      <div className="flex items-baseline justify-between">
        <span className="text-headline">Simulating…</span>
        <span className="tabular text-callout text-fg-muted">{fmtElapsed(progress.elapsedMs)}</span>
      </div>
      <p className="tabular text-right text-callout" data-testid="progress-text">
        {fmtInt(progress.done)} of {fmtInt(progress.total)} hands ({pct}%)
      </p>
      <Progress value={pct} aria-label="Simulation progress" aria-valuetext={`${pct}%`} data-motion-state={pct >= 100 ? 'done' : 'running'} />
      <ul className="flex flex-col">
        {strategyIds.map((id) => {
          const live = progress.partial.find((p) => p.strategyId === id)
          return (
            <li key={id} className="flex h-10 items-center gap-2">
              <Swatch index={seriesIndex(strategyIds, id)} />
              <span className="min-w-0 flex-1 truncate text-callout">{names[id] ?? id}</span>
              <span className="tabular text-headline">{live && live.hands > 0 ? fmtPct(live.evPerHand) : '—'}</span>
            </li>
          )
        })}
      </ul>
      <p className="text-footnote text-fg-muted">Average per hand so far. Settings are locked while running.</p>
      <Button variant="glass" size="md" className="w-full" onClick={onCancel} data-testid="cancel">
        <Square aria-hidden className="size-4" />
        Cancel
      </Button>
    </div>
  )
}
