/**
 * The five first-draft strategies from data/strategy/strategies.json (Vance).
 * Pure apart from small internal state; safe to run in the worker.
 */
import type { Action, BetContext, RoundContext, Strategy } from '@/types'
import { rankOfCode } from '@/engine/hand'
import defs from '@data/strategy/strategies.json'
import { chartLookup } from './chart'

interface StrategyDef { id: string; name: string; bet: { ramp?: { steps: { minCount: number; units: number }[] } } }
const DEFS = (defs as unknown as { strategies: StrategyDef[] }).strategies
const def = (id: string): StrategyDef => {
  const d = DEFS.find((s) => s.id === id)
  if (!d) throw new Error(`strategies.json has no strategy '${id}'`)
  return d
}

/** Basic-strategy action (collapsed chart cell) for a decision. */
export const basicAction = (ctx: RoundContext): Action =>
  chartLookup(ctx.hand, rankOfCode(ctx.dealerUp.code), ctx.rules).action

const flatBet = (ctx: BetContext): number => ctx.baseUnit

/** Basic strategy, flat bet. Baseline for every comparison. */
export function basicFlat(): Strategy {
  const d = def('basic-flat')
  return {
    id: d.id, name: d.name, countSystem: 'none',
    description: 'Plays the basic-strategy chart for the table rules and bets the same amount every round.',
    decide: basicAction,
    bet: flatBet,
  }
}

/** Hi-Lo ramp steps (strategies.json hilo-1-8 bet.ramp.steps), sorted by minCount. */
export const HILO_RAMP = def('hilo-1-8').bet.ramp!.steps.slice().sort((a, b) => a.minCount - b.minCount)

/** Units for a (truncated) true count: the last step whose minCount <= TC. */
export function rampUnits(trueCount: number, steps = HILO_RAMP): number {
  let units = steps[0].units
  for (const s of steps) if (s.minCount <= trueCount) units = s.units
  return units
}

/** Hi-Lo count with a 1-8 spread; plays basic strategy (no deviations in the draft). */
export function hiloRamp(): Strategy {
  const d = def('hilo-1-8')
  return {
    id: d.id, name: d.name, countSystem: 'hilo',
    description: 'Plays basic strategy and keeps the Hi-Lo count, betting 1 unit until the true count reaches +2, then up to 8 units at +5.',
    decide: basicAction,
    bet: (ctx) => rampUnits(ctx.count.trueCount) * ctx.baseUnit,
  }
}

/** Mimic the dealer: hit below 17, follow the table's soft-17 rule, never double/split/surrender. */
export function mimicDealer(): Strategy {
  const d = def('mimic-dealer')
  return {
    id: d.id, name: d.name, countSystem: 'none',
    description: 'Plays like the dealer: hits below 17, stands on 17 or more, and never doubles or splits. A teaching baseline.',
    decide: (ctx) => {
      const { total, soft } = ctx.hand
      if (total < 17) return 'hit'
      if (total === 17 && soft && ctx.rules.dealerHitsSoft17) return 'hit'
      return 'stand'
    },
    bet: flatBet,
  }
}

/** Never bust: basic strategy, but stand instead of hitting any hard 12 or more. */
export function neverBust(): Strategy {
  const d = def('never-bust')
  return {
    id: d.id, name: d.name, countSystem: 'none',
    description: 'Follows basic strategy but never hits a hard 12 or more, so a hand can never bust.',
    decide: (ctx) => {
      const a = basicAction(ctx)
      return a === 'hit' && !ctx.hand.soft && ctx.hand.total >= 12 ? 'stand' : a
    },
    bet: flatBet,
  }
}

/**
 * Basic strategy with a Martingale progression: 1 unit after a win or at the start, double the
 * previous initial bet after a loss, unchanged after a push. If the next bet would exceed the
 * table maximum (or the bankroll, when limited) it records a busted progression and restarts at 1.
 */
export function basicMartingale(): Strategy {
  const d = def('basic-martingale')
  let busts = 0
  return {
    id: d.id, name: d.name, countSystem: 'none',
    description: 'Plays basic strategy and doubles the bet after every loss, going back to 1 unit after a win. Table limits eventually break the progression.',
    decide: basicAction,
    bet: (ctx) => {
      const base = ctx.baseUnit
      if (ctx.lastBet === null || ctx.lastResult === null || ctx.lastResult === 'win') return base
      const next = ctx.lastResult === 'loss' ? ctx.lastBet * 2 : ctx.lastBet
      if (next > ctx.limits.max || (ctx.bankroll !== null && next > ctx.bankroll)) {
        busts++
        return base
      }
      return next
    },
    reset: () => { busts = 0 },
    report: () => ({ progressionBusts: busts }),
  }
}
