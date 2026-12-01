/**
 * Hand evaluation. Pure functions, no I/O, no randomness.
 * Semantics: docs/strategy/rules-spec.md section 2.
 */
import type { Card, HandValue, Rank } from '@/types'

/** Blackjack rank from a card code: J, Q, K and '0' (ten) all collapse to '10'. */
export function rankOfCode(code: string): Rank {
  const c = code[0]
  if (c === 'A') return 'A'
  if (c === '0' || c === 'J' || c === 'Q' || c === 'K') return '10'
  return c as Rank
}

/** Blackjack rank of a card ('A', '2'..'10'). */
export const rankOf = (c: Card): Rank => rankOfCode(c.code)

/** Points of a code with the ace counted as 1. */
export function pointsOfCode(code: string): number {
  const ch = code.charCodeAt(0)
  if (ch >= 50 && ch <= 57) return ch - 48 // '2'..'9'
  if (ch === 65) return 1 // 'A'
  return 10 // '0', J, Q, K
}

/**
 * Total and softness of a set of cards. At most one ace can count as 11;
 * the hand is soft when one does without busting. Bust = total > 21.
 */
export function handValue(cards: readonly Card[]): HandValue {
  let total = 0
  let aces = false
  for (let i = 0; i < cards.length; i++) {
    const code = cards[i].code
    total += pointsOfCode(code)
    if (code.charCodeAt(0) === 65) aces = true
  }
  if (aces && total + 10 <= 21) return { total: total + 10, soft: true }
  return { total, soft: false }
}

/** True for a natural: exactly two cards totalling 21 in an original, unsplit hand. */
export function isNatural(cards: readonly Card[], fromSplit = false): boolean {
  return !fromSplit && cards.length === 2 && handValue(cards).total === 21
}

/** True when the cards total more than 21. */
export const isBust = (cards: readonly Card[]): boolean => handValue(cards).total > 21

/** Rank of a two-card pair (K,Q is a '10' pair), else null. Does not check split rules. */
export function pairRank(cards: readonly Card[]): Rank | null {
  if (cards.length !== 2) return null
  const a = rankOf(cards[0])
  return a === rankOf(cards[1]) ? a : null
}
