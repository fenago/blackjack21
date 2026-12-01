import { motion } from 'motion/react'
import { useEffect, useRef } from 'react'
import type { HandState } from '@/types'
import { cn } from '@/lib/utils'
import { useGame } from '@/ui/hooks/useGame'
import { useReducedMotion } from '@/ui/hooks/useReducedMotion'
import { showsLabel, totalLabel } from '@/ui/lib/cards'
import { distance, transition } from '@/ui/motion'
import { CardWell, ResultPill, TotalPill, type SlotSpec } from './HandWell'

/** Dealer row: label on felt, well, total pill ("Shows 9" until the hole card has flipped). */
export function DealerArea() {
  const { round, roundNo, revealing, clearing } = useGame()
  const reduced = useReducedMotion()
  const d = round.dealer
  const pending = round.phase === 'dealing' && d.cards.length === 0
  const slots: SlotSpec[] = pending
    ? [0, 1].map((i) => ({ key: `${roundNo}-d${i}`, card: null, faceDown: true, dealOrder: i * 2 + 1 }))
    : d.cards.map((c, i) => ({
        key: `${roundNo}-d${i}`,
        card: c,
        faceDown: i === 1 && d.holeCardHidden,
        dealOrder: i < 2 ? i * 2 + 1 : 0,
      }))
  if (round.phase === 'dealerTurn' && round.cardsNeeded > 0)
    slots.push({ key: `${roundNo}-d${slots.length}`, card: null, faceDown: true, dealOrder: 0 })

  const up = d.cards[0]
  const hidden = d.holeCardHidden || revealing
  let pill: React.ReactNode = null
  if (up) {
    if (hidden) pill = <TotalPill testId="dealer-total">{showsLabel(up)}</TotalPill>
    else if (d.isBlackjack) pill = <TotalPill tone="blackjack" testId="dealer-total">Blackjack</TotalPill>
    else if (d.isBust) pill = <TotalPill tone="bust" testId="dealer-total">Bust {d.visible.total}</TotalPill>
    else pill = <TotalPill testId="dealer-total">{d.visible.total}</TotalPill>
  }

  return (
    <section aria-label="Dealer" className={cn('flex flex-col items-center gap-2 transition-[opacity,transform] duration-(--motion-dur-base) ease-exit', clearing && (reduced ? 'opacity-0' : 'translate-x-[-24px] translate-y-[-24px] opacity-0'))}>
      <h2 className="text-callout text-on-felt-muted">
        Dealer{up ? ` · ${hidden ? showsLabel(up) : d.isBust ? 'Bust' : `Has ${d.visible.total}`}` : ''}
      </h2>
      <div className="flex items-center gap-3">
        {slots.length > 0 ? <CardWell slots={slots} reduced={reduced} /> : <EmptyWell />}
        {pill}
      </div>
    </section>
  )
}

function EmptyWell() {
  return <div className="glass-1 glass-flat card-well" style={{ width: 'calc(var(--card-w) * (1 + var(--card-fan) * 3) + 2 * var(--space-3))' }} aria-hidden />
}

function handPill(h: HandState) {
  if (h.cards.length === 0) return null
  if (h.isBlackjack) return <TotalPill tone="blackjack">Blackjack</TotalPill>
  if (h.isBust) return <TotalPill tone="bust">Bust {h.total}</TotalPill>
  return <TotalPill>{totalLabel(h)}</TotalPill>
}

/** Player hand(s). Split: side by side (desktop) / snap row (phone); active hand = outline + lift + text. */
export function PlayerArea() {
  const { round, roundNo, busy, clearing } = useGame()
  const reduced = useReducedMotion()
  const rowRef = useRef<HTMLDivElement>(null)
  const pendingDeal = round.phase === 'dealing' && round.hands.length === 0
  const hands: { cards: (HandState['cards'][number] | null)[]; h: HandState | null }[] = pendingDeal
    ? [{ cards: [null, null], h: null }]
    : round.hands.map((h) => ({ cards: [...h.cards], h }))
  if (round.phase === 'playerTurn' && round.cardsNeeded > 0 && hands[round.activeHand]) hands[round.activeHand].cards.push(null)

  const multi = hands.length > 1
  const settled = round.phase === 'settled'

  useEffect(() => {
    if (!multi) return
    const el = rowRef.current?.querySelector<HTMLElement>('[data-active="true"]')
    el?.scrollIntoView?.({ behavior: reduced ? 'auto' : 'smooth', inline: 'center', block: 'nearest' })
  }, [round.activeHand, multi, reduced])

  return (
    <section
      aria-label="Your hands"
      data-hands={hands.length}
      data-motion-state={busy ? 'running' : 'done'}
      data-testid="player-area"
      className={cn('w-full transition-[opacity,transform] duration-(--motion-dur-base) ease-exit', clearing && (reduced ? 'opacity-0' : 'translate-x-[-24px] translate-y-[-24px] opacity-0'))}
    >
      <div
        ref={rowRef}
        className={cn(
          'flex items-start gap-6 overflow-x-auto px-2 pt-3 pb-2',
          multi ? 'snap-x snap-mandatory justify-start md:justify-center' : 'justify-center',
        )}
      >
        {hands.map(({ cards, h }, i) => {
          const active = multi && round.phase === 'playerTurn' && i === round.activeHand
          const finished = multi && !!h && !active && round.phase === 'playerTurn' && i < round.activeHand
          const slots: SlotSpec[] = cards.map((c, j) => ({
            key: `${roundNo}-h${i}-${j}`,
            card: c,
            faceDown: c == null,
            dealOrder: !h?.fromSplit && j < 2 && round.hands.length <= 1 ? j * 2 : 0,
          }))
          return (
            <motion.div
              key={`${roundNo}-hand-${i}`}
              data-active={active}
              data-testid="player-hand"
              className={cn('flex shrink-0 snap-center flex-col items-center gap-2 rounded-lg', multi && 'w-[85vw] md:w-auto', active && 'hand-active')}
              animate={{ y: active && !reduced ? distance.activeHandLift : 0 }}
              transition={transition.activeHand}
            >
              <h2 className={cn('text-callout', active ? 'glass-1 glass-flat rounded-full px-3 py-1 font-semibold text-fg' : 'text-on-felt-muted')}>
                {multi ? `Hand ${i + 1} of ${hands.length}` : 'You'}
                {h?.doubled ? ' · Doubled' : ''}
              </h2>
              <div className="flex items-center gap-3">
                <CardWell slots={slots} reduced={reduced} dimmed={finished} />
                {h && handPill(h)}
              </div>
              {settled && multi && h?.outcome && <ResultPill outcome={h.outcome} net={h.net ?? 0} />}
            </motion.div>
          )
        })}
      </div>
    </section>
  )
}
