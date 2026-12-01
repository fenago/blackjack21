/**
 * Rule application helpers. Semantics: docs/strategy/rules-spec.md (Vance).
 * Presets live in src/types (RULES_PRESETS); this file re-exports them for convenience.
 */
import type { HandOutcome, HandValue, RulesConfig } from '@/types'

export { DEFAULT_RULES, RULES_PRESETS, DEFAULT_PRESET_ID, PLAY_DEFAULT_RULES, PLAY_DEFAULT_PRESET_ID } from '@/types'

const VALID_DECKS = [1, 2, 4, 6, 8]

/** Human-readable problems with a rule set; empty when valid. Never throws. */
export function validateRules(r: RulesConfig): string[] {
  const out: string[] = []
  if (!VALID_DECKS.includes(r.decks)) out.push('decks must be 1, 2, 4, 6 or 8')
  if (!(r.penetration >= 0.5 && r.penetration <= 0.9)) out.push('penetration must be between 0.5 and 0.9')
  if (!Number.isInteger(r.maxSplitHands) || r.maxSplitHands < 2 || r.maxSplitHands > 4)
    out.push('maxSplitHands must be an integer from 2 to 4')
  if (r.blackjackPays !== 1.5 && r.blackjackPays !== 1.2) out.push('blackjackPays must be 1.5 (3:2) or 1.2 (6:5)')
  if (!['any', '9-11', '10-11'].includes(r.doubleOn)) out.push("doubleOn must be 'any', '9-11' or '10-11'")
  if (!['none', 'late'].includes(r.surrender)) out.push("surrender must be 'none' or 'late'")
  return out
}

/** Dealer draws below 17, and on soft 17 only under H17. */
export const dealerShouldHit = (v: HandValue, r: RulesConfig): boolean =>
  v.total < 17 || (v.total === 17 && v.soft && r.dealerHitsSoft17)

/** Whether `doubleOn` permits doubling this two-card value. Soft doubles only with 'any'. */
export function canDoubleValue(v: HandValue, r: RulesConfig): boolean {
  if (r.doubleOn === 'any') return true
  if (v.soft) return false
  return r.doubleOn === '9-11' ? v.total >= 9 && v.total <= 11 : v.total === 10 || v.total === 11
}

/** Exact natural payout for a stake: 3:2 -> stake * 3 / 2, 6:5 -> stake * 6 / 5 (no rounding). */
export function naturalPayout(stake: number, r: RulesConfig): number {
  return r.blackjackPays === 1.2 ? (stake * 6) / 5 : (stake * 3) / 2
}

/**
 * Net result for one hand. `stake` is the hand's final stake (already doubled if doubled);
 * for 'blackjack' and 'surrender' it is the initial bet.
 */
export function payout(o: HandOutcome, stake: number, r: RulesConfig): number {
  switch (o) {
    case 'blackjack': return naturalPayout(stake, r)
    case 'win': return stake
    case 'push': return 0
    case 'surrender': return -stake / 2
    case 'loss':
    case 'bust': return -stake
  }
}

/** Chart id for the table's soft-17 rule (strategies.json common.chartByRules). */
export const chartIdFor = (r: RulesConfig): 'multi-deck-s17-das' | 'multi-deck-h17-das' =>
  r.dealerHitsSoft17 ? 'multi-deck-h17-das' : 'multi-deck-s17-das'

/** Cards dealt at which the cut card is reached (rules-spec section 3: dealt >= penetration x size). */
export const cutCardAt = (decks: number, penetration: number): number => penetration * decks * 52

/** True when the chart is only an approximation (charts cover 4-8 decks). */
export const chartApproximate = (r: RulesConfig): boolean => r.decks < 4
