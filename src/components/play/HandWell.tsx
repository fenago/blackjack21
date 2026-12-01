import { CircleCheck, CircleMinus, CircleSlash, Equal, Flag, Sparkles } from 'lucide-react'
import type { ReactNode } from 'react'
import type { Card, HandOutcome } from '@/types'
import { cn } from '@/lib/utils'
import { fmtSignedInt } from '@/ui/lib/format'
import { PlayingCard } from './PlayingCard'

export interface SlotSpec {
  key: string
  card: Card | null
  faceDown: boolean
  dealOrder: number
}

/** Pill next to a well: "Hard 16", "Soft 17", "Blackjack", "Bust 23", "Shows 9". Never red. */
export function TotalPill({ children, tone = 'default', testId }: { children: ReactNode; tone?: 'default' | 'blackjack' | 'bust'; testId?: string }) {
  return (
    <span
      data-testid={testId}
      className={cn(
        'glass-1 glass-flat tabular inline-flex h-8 shrink-0 items-center gap-1.5 rounded-full px-3 text-headline whitespace-nowrap',
        tone === 'blackjack' && 'text-accent',
        tone === 'bust' && 'text-fg-muted',
      )}
    >
      {tone === 'blackjack' && <Sparkles aria-hidden className="size-4" />}
      {tone === 'bust' && <CircleSlash aria-hidden className="size-4" />}
      {children}
    </span>
  )
}

const OUTCOME: Record<HandOutcome, { label: string; Icon: typeof CircleCheck; good: boolean }> = {
  blackjack: { label: 'Blackjack', Icon: Sparkles, good: true },
  win: { label: 'Win', Icon: CircleCheck, good: true },
  push: { label: 'Push', Icon: Equal, good: false },
  loss: { label: 'Lose', Icon: CircleMinus, good: false },
  bust: { label: 'Bust', Icon: CircleSlash, good: false },
  surrender: { label: 'Surrendered', Icon: Flag, good: false },
}

export function ResultPill({ outcome, net }: { outcome: HandOutcome; net: number }) {
  const o = OUTCOME[outcome]
  return (
    <span
      data-testid="hand-result"
      className={cn('glass-1 glass-flat tabular inline-flex h-8 items-center gap-1.5 rounded-full px-3 text-callout', o.good ? 'text-success' : 'text-fg-muted')}
    >
      <o.Icon aria-hidden className="size-4" />
      {o.label} {outcome === 'push' ? '' : fmtSignedInt(net)}
    </span>
  )
}

/** Glass-1 flat well with fanned cards (left = i * card-w * card-fan). */
export function CardWell({ slots, reduced, dimmed = false, className }: { slots: SlotSpec[]; reduced: boolean; dimmed?: boolean; className?: string }) {
  const n = Math.max(slots.length, 4)
  return (
    <div
      className={cn('glass-1 glass-flat card-well relative', className)}
      style={{ width: `calc(var(--card-w) * (1 + var(--card-fan) * ${n - 1}) + 2 * var(--space-3))` }}
    >
      <div className="relative" style={{ height: 'calc(var(--card-w) * 314 / 226)' }}>
        {slots.map((s, i) => (
          <div key={s.key} className="absolute top-0" style={{ left: `calc(${i} * var(--card-w) * var(--card-fan))`, zIndex: i }}>
            <PlayingCard card={s.card} faceDown={s.faceDown} dealOrder={s.dealOrder} jitterIndex={i} reduced={reduced} dimmed={dimmed} />
          </div>
        ))}
      </div>
    </div>
  )
}
