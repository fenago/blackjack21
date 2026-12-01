/**
 * Card counting. First draft: Hi-Lo only (strategies.json hilo-1-8 `count`).
 * Tags by code character: 2-6 = +1, 7-9 = 0, ten/J/Q/K/A = -1. Balanced, IRC 0.
 * TC = RC / (cardsRemaining / 52), truncated toward zero by default.
 */
import type { Card, CountSnapshot, CountSystemId } from '@/types'
import { NO_COUNT } from '@/types'

export type TcRounding = 'trunc' | 'floor' | 'round'

/** Hi-Lo tag for a card code. */
export function hiLoTag(code: string): number {
  const ch = code.charCodeAt(0)
  if (ch >= 50 && ch <= 54) return 1 // '2'..'6'
  if (ch >= 55 && ch <= 57) return 0 // '7'..'9'
  return -1 // 'A', '0', J, Q, K
}

/** Hi-Lo sum over cards. */
export function hiLoSum(cards: readonly Card[]): number {
  let s = 0
  for (let i = 0; i < cards.length; i++) s += hiLoTag(cards[i].code)
  return s
}

/** Build a snapshot from a running count and the undrawn cards in the shoe. */
export function snapshotOf(running: number, cardsRemaining: number, rounding: TcRounding = 'trunc'): CountSnapshot {
  const decksRemaining = cardsRemaining / 52
  // Guard only against an empty shoe; cannot happen at penetration <= 0.9.
  const trueExact = running / Math.max(decksRemaining, 1 / 52)
  const r = rounding === 'trunc' ? Math.trunc(trueExact) : rounding === 'floor' ? Math.floor(trueExact) : Math.round(trueExact)
  return { system: 'hilo', running, trueCount: r + 0, trueExact, decksRemaining } // + 0 turns -0 into 0
}

/** Running Hi-Lo counter. Reset on every reshuffle; feed it `RoundResult.cardsSeen` after each round. */
export class HiLoCounter {
  readonly system: CountSystemId = 'hilo'
  running = 0
  readonly rounding: TcRounding
  constructor(rounding: TcRounding = 'trunc') { this.rounding = rounding }
  reset(): void { this.running = 0 }
  see(c: Card | string): void { this.running += hiLoTag(typeof c === 'string' ? c : c.code) }
  seeAll(cards: readonly Card[]): void { this.running += hiLoSum(cards) }
  /** Count between rounds. */
  snapshot(cardsRemaining: number): CountSnapshot { return snapshotOf(this.running, cardsRemaining, this.rounding) }
  /** Count including cards visible in the current round (not yet fed with `see`). */
  snapshotWith(visible: readonly Card[], cardsRemaining: number): CountSnapshot {
    return snapshotOf(this.running + hiLoSum(visible), cardsRemaining, this.rounding)
  }
}

export { NO_COUNT }
