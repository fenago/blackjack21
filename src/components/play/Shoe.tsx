import { WifiOff } from 'lucide-react'
import { cn } from '@/lib/utils'
import { useGame } from '@/ui/hooks/useGame'
import { useReducedMotion } from '@/ui/hooks/useReducedMotion'
import { fmtInt } from '@/ui/lib/format'
import { CardBack } from './CardBack'
import { SHOE_ORIGIN_ID } from './PlayingCard'

/** The shoe object on the table: origin of every deal, "Dealing…" shimmer when the API is slow (MV-01b). */
export function ShoeObject({ className }: { className?: string }) {
  const { dealingSlow } = useGame()
  const reduced = useReducedMotion()
  return (
    <div className={cn('pointer-events-none flex flex-col items-center gap-1 pt-2 pr-2', className)} aria-hidden={!dealingSlow}>
      <div id={SHOE_ORIGIN_ID} className="relative max-md:invisible" style={{ width: 'calc(var(--card-w) * 0.6)', aspectRatio: 'var(--card-ratio)' }}>
        {[0, 1, 2].map((i) => (
          <span key={i} className="absolute inset-0 overflow-hidden rounded-[6px] shadow-card" style={{ transform: `translate(${i * 2}px, ${-i * 2}px) rotate(-8deg)` }}>
            <CardBack />
          </span>
        ))}
        {dealingSlow && !reduced && (
          <span
            className="absolute inset-0 overflow-hidden rounded-[6px]"
            style={{ transform: 'rotate(-8deg)' }}
          >
            <span className="absolute inset-y-0 w-full animate-[shoe-sheen_1.2s_linear_infinite] bg-[linear-gradient(105deg,transparent_40%,rgb(255_255_255/.35)_50%,transparent_60%)]" />
          </span>
        )}
      </div>
      <span className={cn('text-footnote text-on-felt-muted transition-opacity duration-(--motion-dur-fast)', dealingSlow ? 'opacity-100' : 'opacity-0')} role={dealingSlow ? 'status' : undefined}>
        Dealing…
      </span>
    </div>
  )
}

export function OfflineBadge() {
  const { shoeKind, requestedShoe } = useGame()
  // Only after a real fallback from the API; the seeded ?shoe=local test shoe is intentional.
  if (shoeKind !== 'local' || requestedShoe === 'local') return null
  return (
    <span className="glass-1 glass-flat inline-flex h-7 items-center gap-1.5 rounded-full px-2.5 text-footnote font-semibold text-warning" data-testid="offline-badge" title="Cards from the built-in shuffler">
      <WifiOff aria-hidden className="size-3.5" />
      Offline shoe
    </span>
  )
}

/** "214 cards left" + bar with cut-card marker. */
export function ShoeMeter({ compact = false }: { compact?: boolean }) {
  const { remaining, shoeSize, cutAt } = useGame()
  const pct = shoeSize ? (remaining / shoeSize) * 100 : 0
  const cutPct = shoeSize ? (cutAt / shoeSize) * 100 : 0
  return (
    <div className={cn('flex flex-col gap-1.5', compact ? 'min-w-28' : 'w-full')}>
      <div className="flex items-center justify-between gap-2">
        <span className="tabular text-callout" data-testid="shoe-remaining">
          {fmtInt(remaining)} cards left
        </span>
        {!compact && <OfflineBadge />}
      </div>
      <div
        className="relative h-1.5 w-full rounded-full bg-border-subtle"
        role="meter"
        aria-label="Cards left in shoe"
        aria-valuemin={0}
        aria-valuemax={shoeSize}
        aria-valuenow={remaining}
        aria-valuetext={`${fmtInt(remaining)} of ${fmtInt(shoeSize)} cards left`}
      >
        <div className="h-full origin-left rounded-full bg-fg-muted transition-transform duration-(--motion-dur-base) ease-standard" style={{ transform: `scaleX(${pct / 100})` }} />
        <span aria-hidden className="absolute -top-[3px] h-3 w-0.5 bg-accent" style={{ left: `${cutPct}%` }} />
      </div>
      {!compact && (
        <span className="text-footnote text-fg-muted" style={{ paddingLeft: `max(0px, calc(${cutPct}% - 24px))` }}>
          Cut card
        </span>
      )}
    </div>
  )
}
