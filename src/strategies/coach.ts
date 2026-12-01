/**
 * Strategy coach for the Play screen: the basic-strategy move for the current decision,
 * with where it came from in the chart so the UI can explain it ("Hard 16 vs 10: Hit").
 */
import type { Action, RoundState } from '@/types'
import { decisionContext } from '@/engine/round'
import { rankOfCode } from '@/engine/hand'
import { chartLookup, type ChartLookup } from './chart'

export interface CoachAdvice extends ChartLookup {
  /** Short label for the hand, e.g. 'Hard 16', 'Soft 18', 'Pair of 8s', 'Soft 12'. */
  handLabel: string
}

const ACTION_LABEL: Record<Action, string> = {
  hit: 'Hit', stand: 'Stand', double: 'Double', split: 'Split', surrender: 'Surrender',
}

/** User-facing label for an action ('Hit', 'Double', ...). */
export const actionLabel = (a: Action): string => ACTION_LABEL[a]

/**
 * Basic-strategy advice for the active hand, or null when no decision is pending.
 * `bankroll` (Play funds at the start of the round; null = unlimited) collapses unaffordable
 * doubles and splits the same way the chart rules do.
 */
export function coachAdvice(state: RoundState, bankroll: number | null = null): CoachAdvice | null {
  const ctx = decisionContext(state, undefined, bankroll)
  if (!ctx) return null
  const look = chartLookup(ctx.hand, rankOfCode(ctx.dealerUp.code), ctx.rules)
  const handLabel =
    look.table === 'pairs' ? `Pair of ${look.row === 'A' ? 'aces' : look.row + 's'}`
    : look.table === 'hard' ? `Hard ${ctx.hand.total}`
    : `Soft ${ctx.hand.total}`
  return { ...look, handLabel }
}

/** Just the recommended action, or null when no decision is pending. */
export function coachAction(state: RoundState, bankroll: number | null = null): Action | null {
  return coachAdvice(state, bankroll)?.action ?? null
}

/** True if `action` is the basic-strategy move (used for "flag mistakes after the move", D7). */
export function isBasicMove(state: RoundState, action: Action, bankroll: number | null = null): boolean | null {
  const a = coachAction(state, bankroll)
  return a === null ? null : a === action
}
