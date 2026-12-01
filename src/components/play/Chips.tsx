import { animate } from 'motion/react'
import { useRef } from 'react'
import { CHIP_VALUES, PLAY_LIMITS } from '@/types'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { useGame } from '@/ui/hooks/useGame'
import { useReducedMotion } from '@/ui/hooks/useReducedMotion'
import { fmtInt } from '@/ui/lib/format'
import { distance, duration, ease } from '@/ui/motion'

/** Greedy chip breakdown for the visual stack. */
function chipsFor(amount: number): number[] {
  const out: number[] = []
  let left = amount
  for (const v of [...CHIP_VALUES].sort((a, b) => b - a)) {
    while (left >= v && out.length < 40) {
      out.push(v)
      left -= v
    }
  }
  return out
}

/** Bet circle + chip stack (top 5 + "+n" badge) + "Bet 25" label. */
export function BetCircle() {
  const { bet, round } = useGame()
  const inRound = round.phase !== 'betting' && round.phase !== 'settled'
  const amount = inRound ? round.hands.reduce((s, h) => s + h.bet, 0) || round.baseBet : bet
  const chips = chipsFor(amount)
  const shown = chips.slice(-5)
  return (
    <div className="flex flex-col items-center gap-2">
      <div className="bet-circle relative" aria-hidden>
        {shown.map((v, i) => (
          <span
            key={`${i}-${v}`}
            className="chip-token absolute"
            data-value={v}
            style={{ transform: `translateY(${-i * distance.chipStackOffset}px) scale(0.86)` }}
          >
            {v}
          </span>
        ))}
        {chips.length > 5 && (
          <span className="glass-1 glass-flat absolute -right-2 -bottom-1 rounded-full px-1.5 text-footnote font-semibold">+{chips.length - 5}</span>
        )}
      </div>
      <p className={cn('tabular text-headline', amount ? 'text-on-felt' : 'text-callout text-on-felt-muted')} data-testid="bet-amount">
        {amount ? `Bet ${fmtInt(amount)}` : 'Place a bet'}
      </p>
    </div>
  )
}

/** Chip tray: "Add 25" buttons + Clear; over-limit text (not motion only). Active only between rounds. */
export function ChipTray({ className }: { className?: string }) {
  const { addChip, clearBet, bet, bankroll, betMessage, round } = useGame()
  const reduced = useReducedMotion()
  const active = round.phase === 'betting' || round.phase === 'settled'
  const refs = useRef<Record<number, HTMLButtonElement | null>>({})

  const onChip = (v: number) => {
    if (!active) return
    const blocked = bet + v > PLAY_LIMITS.max || bet + v > bankroll
    addChip(v)
    const el = refs.current[v]
    if (blocked && el && !reduced) {
      const x = distance.chipNudgeX
      animate(el, { x: [0, -x, x, -x / 2, 0] }, { duration: duration.base, ease: ease.standard })
    }
  }

  return (
    <div className={cn('flex flex-col items-center gap-1', className)}>
      <div
        role="group"
        aria-label="Chips"
        aria-disabled={!active}
        className={cn('glass-1 glass-flat flex items-center gap-3 overflow-x-auto rounded-full p-2', !active && 'opacity-50')}
      >
        {CHIP_VALUES.map((v) => (
          <button
            key={v}
            ref={(el) => {
              refs.current[v] = el
            }}
            type="button"
            className="chip-token shrink-0 transition-transform duration-(--motion-dur-instant) active:scale-(--motion-chip-press-scale)"
            data-value={v}
            aria-label={`Add ${v}`}
            aria-disabled={!active}
            onClick={() => onChip(v)}
          >
            {v}
          </button>
        ))}
        <Button variant="ghost" size="md" onClick={() => active && clearBet()} aria-disabled={!active || bet === 0} className="text-callout">
          Clear
        </Button>
      </div>
      <p className="min-h-5 text-callout text-warning" data-testid="bet-message">
        {betMessage ?? ''}
      </p>
    </div>
  )
}
