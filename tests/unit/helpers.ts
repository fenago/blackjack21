import type { Action, RoundState, RulesConfig } from '@/types'
import { DEFAULT_RULES } from '@/types'
import { createRound, step } from '@/engine'
import { LocalShoe } from '@/shoe'

export const rules = (patch: Partial<RulesConfig> = {}): RulesConfig => ({ ...DEFAULT_RULES, ...patch })

/**
 * Play a rigged round: deal `codes` in order (P, D-up, P, D-hole, then hits/dealer draws), apply
 * `actions` in order at each player decision. Stops when the round settles, or when a decision is
 * pending and no actions are left (so tests can inspect a mid-round state).
 */
export function play(codes: string[], actions: Action[] = [], r: RulesConfig = DEFAULT_RULES, bet = 1) {
  const shoe = LocalShoe.fromCodes(codes)
  let s: RoundState = step(createRound(r), { type: 'bet', amount: bet })
  const queue = [...actions]
  for (let guard = 0; guard < 500; guard++) {
    if (s.cardsNeeded > 0) {
      s = step(s, { type: 'cards', cards: shoe.drawSync(s.cardsNeeded) })
      continue
    }
    if (s.phase === 'playerTurn') {
      const a = queue.shift()
      if (!a) break
      const next = step(s, { type: 'action', action: a })
      if (next === s) throw new Error(`illegal action ${a}; legal: ${s.legalActions.join(',')}`)
      s = next
      continue
    }
    break
  }
  return { state: s, shoe, unusedActions: queue }
}

export const codesOf = (cs: { code: string }[]) => cs.map((c) => c.code)
