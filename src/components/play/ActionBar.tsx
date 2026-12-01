import { ChevronsUp, Flag, Hand, Lightbulb, Plus, Split, type LucideIcon } from 'lucide-react'
import { useEffect, useRef } from 'react'
import type { Action } from '@/types'
import { Button } from '@/components/ui/button'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { cn } from '@/lib/utils'
import { useGame } from '@/ui/hooks/useGame'
import { usePrefs } from '@/ui/hooks/usePrefs'
import { fmtInt } from '@/ui/lib/format'

export const ACTIONS: { action: Action; label: string; key: string; Icon: LucideIcon }[] = [
  { action: 'hit', label: 'Hit', key: 'H', Icon: Plus },
  { action: 'stand', label: 'Stand', key: 'S', Icon: Hand },
  { action: 'double', label: 'Double', key: 'D', Icon: ChevronsUp },
  { action: 'split', label: 'Split', key: 'P', Icon: Split },
  { action: 'surrender', label: 'Surrender', key: 'R', Icon: Flag },
]

/** Why an action is disabled (states.md "action-disabled"). Legality itself comes from the engine. */
function disabledReason(a: Action, g: ReturnType<typeof useGame>): string | null {
  const { round, actions, busy } = g
  if (actions.includes(a) && !busy) return null
  if (round.phase === 'dealerTurn') return "Dealer's turn. Press Space to skip."
  if (round.phase !== 'playerTurn') return 'Place a bet and deal first.'
  if (busy) return 'Wait for the cards to land.'
  if (round.legalActions.includes(a)) return `Not enough bankroll to ${a}.`
  const h = round.hands[round.activeHand]
  switch (a) {
    case 'surrender':
      return round.rules.surrender === 'none' ? "Surrender isn't allowed at this table." : 'Surrender is only allowed on your first two cards.'
    case 'split':
      if (h && h.cards.length === 2 && round.hands.length >= round.rules.maxSplitHands) return `You can split to ${round.rules.maxSplitHands} hands at most.`
      return 'Split needs two cards of the same value.'
    case 'double':
      return h?.splitAces ? "Split aces can't be doubled." : 'Double is only allowed on your first two cards.'
    default:
      return 'Not available right now.'
  }
}

/**
 * Bottom controls. Betting/settled: Deal (primary). Player turn: Hit · Stand · Double · Split · Surrender
 * in fixed order; disabled ones stay focusable (aria-disabled) so their reason shows on hover/focus.
 */
export function ActionBar() {
  const g = useGame()
  const { prefs } = usePrefs()
  const { round, actions, busy, canDeal, dealReason, deal, act, coachBest, bankrollEmpty } = g
  const betweenRounds = round.phase === 'betting' || round.phase === 'settled'
  // Rule-dependent actions the table doesn't offer are hidden, not shown disabled (Double/Split stay).
  const shown = ACTIONS.filter((a) => a.action !== 'surrender' || round.rules.surrender !== 'none')
  const barRef = useRef<HTMLDivElement>(null)
  const dealRef = useRef<HTMLButtonElement>(null)

  // Focus: first enabled action once cards have landed (AC-PLAY-03); Deal when the round settles (AC-PLAY-06).
  const decisionKey = `${round.phase}-${round.activeHand}-${round.hands.map((h) => h.cards.length).join('.')}`
  useEffect(() => {
    if (busy || round.phase !== 'playerTurn' || actions.length === 0) return
    const active = document.activeElement
    if (document.querySelector('[role="dialog"]')) return
    if (active && active !== document.body && !barRef.current?.contains(active) && active.tagName !== 'BUTTON') return
    const first = ACTIONS.find((a) => actions.includes(a.action))
    barRef.current?.querySelector<HTMLButtonElement>(`[data-action="${first?.action}"]`)?.focus({ preventScroll: true })
  }, [busy, decisionKey, actions, round.phase])

  useEffect(() => {
    if (round.phase !== 'settled' || busy || bankrollEmpty) return
    if (document.querySelector('[role="dialog"]')) return
    dealRef.current?.focus({ preventScroll: true })
  }, [round.phase, busy, bankrollEmpty])

  return (
    <div ref={barRef} className={cn("glass-2 w-full rounded-lg p-3 md:w-auto", betweenRounds ? "md:min-w-[280px]" : "md:min-w-[520px]")} data-testid="action-bar">
      {betweenRounds ? (
        <div className="flex flex-col gap-1">
          <Button
            ref={dealRef}
            variant="primary"
            size="xl"
            className="w-full"
            aria-disabled={!canDeal}
            aria-describedby={dealReason ? 'deal-reason' : undefined}
            onClick={() => canDeal && deal()}
            data-testid="deal"
          >
            {round.phase === 'settled' ? 'Deal next hand' : 'Deal'}
            <kbd className="kbd hidden border-current/30 text-current md:inline-grid">Space</kbd>
          </Button>
          {dealReason && (
            <p id="deal-reason" className="text-center text-callout text-fg-muted">
              {dealReason}
            </p>
          )}
        </div>
      ) : (
        <div className={cn('grid gap-2', shown.length === 5 ? 'grid-cols-5 gap-1.5 md:grid-cols-[repeat(5,minmax(88px,auto))] md:gap-2' : 'grid-cols-4')} role="group" aria-label="Actions">
          {shown.map(({ action, label, key, Icon }) => {
            const reason = disabledReason(action, g)
            const enabled = reason === null
            const isBest = prefs.coach === 'before' && coachBest?.action === action
            const h = round.hands[round.activeHand]
            const sub = action === 'double' && h && enabled ? ` (bet ${fmtInt(h.bet * 2)})` : ''
            const reasonId = `reason-${action}`
            return (
              <Tooltip key={action}>
                <TooltipTrigger
                  asChild
                  // Programmatic focus (AC-PLAY-03) must not pop the shortcut tooltip: open on hover or
                  // keyboard :focus-visible only. Radix skips its open handler when the event is default-prevented.
                  onFocus={(e) => {
                    if (!e.currentTarget.matches(':focus-visible')) e.preventDefault()
                  }}
                >
                  <Button
                    variant="glass"
                    size="lg"
                    data-action={action}
                    data-coach-best={isBest || undefined}
                    aria-disabled={!enabled}
                    aria-keyshortcuts={key}
                    aria-describedby={reason ? reasonId : isBest ? 'coach-best' : undefined}
                    className={cn('relative h-14 min-w-0 flex-col gap-0.5 px-1 text-footnote md:h-12 md:flex-row md:gap-2 md:px-3 md:text-headline', !enabled && '[&>*]:opacity-45', shown.length === 5 && 'max-md:px-0 max-md:tracking-tight')}
                    onClick={() => enabled && act(action)}
                  >
                    <Icon aria-hidden className="size-5" strokeWidth={1.75} />
                    <span>
                      {label}
                      <span className="sr-only">{sub}</span>
                    </span>
                    {/* 5 buttons + kbd would wrap the controls row at 1280 and cost table height; the shortcut stays in the tooltip. */}
                    <kbd className={cn('kbd hidden', shown.length === 5 ? '2xl:inline-grid' : 'lg:inline-grid')} aria-hidden>
                      {key}
                    </kbd>
                    {isBest && (
                      <span className="absolute -top-2.5 -right-1 inline-flex h-5 items-center gap-0.5 rounded-full bg-info-soft px-1.5 text-footnote font-semibold text-info !opacity-100" style={{ backdropFilter: 'none' }}>
                        <Lightbulb aria-hidden className="size-3" />
                        Coach
                      </span>
                    )}
                  </Button>
                </TooltipTrigger>
                <TooltipContent>
                  {reason ?? (
                    <span>
                      {label}
                      {sub} <kbd className="kbd ml-1">{key}</kbd>
                    </span>
                  )}
                </TooltipContent>
              </Tooltip>
            )
          })}
          <div className="sr-only">
            {shown.map(({ action }) => {
              const reason = disabledReason(action, g)
              return reason ? (
                <span key={action} id={`reason-${action}`}>
                  {reason}
                </span>
              ) : null
            })}
          </div>
          {prefs.coach === 'before' && coachBest && (
            <span id="coach-best" className="sr-only">
              Coach suggests this move.
            </span>
          )}
        </div>
      )}
    </div>
  )
}
