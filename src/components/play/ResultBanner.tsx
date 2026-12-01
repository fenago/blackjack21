import { AnimatePresence, motion } from 'motion/react'
import { CircleCheck, CircleMinus, CircleSlash, Equal, Flag, Sparkles } from 'lucide-react'
import { useEffect, useRef } from 'react'
import type { HandOutcome } from '@/types'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { useGame } from '@/ui/hooks/useGame'
import { useReducedMotion } from '@/ui/hooks/useReducedMotion'
import { useToasts } from '@/ui/hooks/useToasts'
import { fmtInt, fmtSignedInt } from '@/ui/lib/format'
import { variants } from '@/ui/motion'
import { BlackjackTitle } from './BlackjackTitle'

const ROW: Record<HandOutcome, { title: string; Icon: typeof CircleCheck; tone: 'success' | 'muted' | 'accent' }> = {
  blackjack: { title: 'Blackjack!', Icon: Sparkles, tone: 'accent' },
  win: { title: 'You win', Icon: CircleCheck, tone: 'success' },
  push: { title: 'Push', Icon: Equal, tone: 'muted' },
  loss: { title: 'Dealer wins', Icon: CircleMinus, tone: 'muted' },
  bust: { title: 'Bust', Icon: CircleSlash, tone: 'muted' },
  surrender: { title: 'Surrendered:', Icon: Flag, tone: 'muted' },
}

/**
 * Banner zone between dealer and player (reserved height, so no layout shift). Shows the result
 * banner when settled, or the bankroll-empty panel. Loss styling is neutral (no red, no shake).
 */
export function BannerZone() {
  const { round, revealing, clearing, bankrollEmpty, resetBankroll, busy } = useGame()
  const reduced = useReducedMotion()
  const { setHold } = useToasts()
  const res = round.result
  const show = round.phase === 'settled' && !!res && !revealing && !clearing
  const v = reduced ? variants.fadeReduced : variants.banner

  useEffect(() => {
    setHold(show)
    return () => setHold(false)
  }, [show, setHold])

  let content: React.ReactNode = null
  if (show && res) {
    const single = round.hands.length === 1 ? round.hands[0] : null
    const outcome: HandOutcome | null = single?.outcome ?? null
    const row = outcome ? ROW[outcome] : null
    const Icon = row?.Icon ?? (res.net > 0 ? CircleCheck : res.net < 0 ? CircleMinus : Equal)
    const tone = row?.tone ?? (res.net > 0 ? 'success' : 'muted')
    const amount =
      outcome === 'push' ? 'Bet returned' : outcome === 'surrender' ? 'half your bet returned.' : single ? fmtSignedInt(single.net ?? 0) : `Net ${fmtSignedInt(res.net)}`
    content = (
      <motion.div
        key="banner"
        role="group"
        aria-label="Round result"
        data-testid="result-banner"
        data-motion-state="running"
        onAnimationComplete={(def) => {
          if (def === 'shown') document.querySelector('[data-testid="result-banner"]')?.setAttribute('data-motion-state', 'done')
        }}
        variants={v}
        initial="hidden"
        animate="shown"
        exit="exit"
        className={cn('glass-3 flex min-w-[280px] max-w-[420px] items-center gap-4 px-6 py-4', outcome === 'blackjack' && 'glow-accent')}
      >
        <Icon aria-hidden className={cn('size-6 shrink-0', tone === 'success' && 'text-success', tone === 'accent' && 'text-accent', tone === 'muted' && 'text-fg-muted')} />
        <div className="flex flex-col">
          {outcome === 'blackjack' ? <BlackjackTitle /> : <span className="text-title-2">{row?.title ?? (res.net > 0 ? 'You win' : res.net < 0 ? 'Dealer wins' : 'Push')}</span>}
          <span className={cn('tabular text-headline', tone === 'success' || tone === 'accent' ? 'text-success' : 'text-fg-muted')}>{amount}</span>
        </div>
      </motion.div>
    )
  } else if (bankrollEmpty && (round.phase === 'betting' || (round.phase === 'settled' && !revealing)) && !busy) {
    content = (
      <motion.div key="empty" variants={v} initial="hidden" animate="shown" exit="exit" className="glass-2 flex max-w-[420px] flex-col items-center gap-3 p-5 text-center" data-testid="bankroll-empty">
        <p className="text-body">You're out of chips. That happens to everyone here. Reset to {fmtInt(1000)} and keep practising?</p>
        <ResetButton onReset={resetBankroll} />
      </motion.div>
    )
  }
  return (
    // Reserved gap between the hands; the banner floats over it (and the well padding) so it never
    // costs card height. z above the wells, below sheets.
    <div className="relative h-10 w-full shrink-0 md:h-14">
      <div className="absolute inset-x-0 top-1/2 z-[25] flex -translate-y-1/2 justify-center">
        <AnimatePresence mode="wait">{content}</AnimatePresence>
      </div>
    </div>
  )
}

function ResetButton({ onReset }: { onReset: () => void }) {
  const ref = useRef<HTMLButtonElement>(null)
  useEffect(() => {
    if (!document.querySelector('[role="dialog"]')) ref.current?.focus()
  }, [])
  return (
    <Button variant="primary" size="md" ref={ref} onClick={onReset} data-testid="reset-bankroll">
      Reset bankroll to 1,000
    </Button>
  )
}
