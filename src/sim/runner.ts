/**
 * Pure batch simulation runner (no worker or DOM globals; Vitest calls it directly).
 *
 * Every strategy plays on its own LocalShoe seeded with `config.seed`, in lockstep (round i of
 * every strategy before round i + 1): common random numbers, so per-round paired differences
 * against the baseline (strategyIds[0]) are computed on the fly without storing rounds.
 * Rounds are played by the same pure `step()` reducer the Play screen uses.
 */
import type {
  CountSnapshot, LastResult, OutcomeCounts, PairedComparison, RoundResult, RulesConfig, SimConfig, SimHooks,
  SimResult, SimStats, Strategy, StrategyProgress, StrategyResult, TableLimits,
} from '@/types'
import { NO_COUNT } from '@/types'
import { createRound, decisionContext, step, visibleCards } from '@/engine/round'
import { HiLoCounter } from '@/engine/count'
import { validateRules } from '@/engine/rules'
import { LocalShoe } from '@/shoe/LocalShoe'
import { getStrategy } from '@/strategies/registry'
import { SeriesSampler, Welford, ci95, seriesStride } from './stats'

/** Minimum interval between progress callbacks (<= 10 per second). */
export const PROGRESS_INTERVAL_MS = 100
const CHECK_EVERY = 1024

interface Lane {
  strategy: Strategy
  shoe: LocalShoe
  counter: HiLoCounter | null
  w: Welford
  diff: Welford | null
  totalInitialBet: number
  totalWagered: number
  net: number
  maxBet: number
  bankroll: number
  minBankroll: number
  ruinedAtHand: number | null
  outcomes: OutcomeCounts
  series: SeriesSampler
  lastResult: LastResult
  lastNet: number | null
  lastBet: number | null
}

/** Result of one simulated round for one lane. */
export interface LaneRound { bet: number; net: number; wagered: number; result: RoundResult }

/** Default config pieces the UI may omit. */
export const DEFAULT_SERIES_POINTS = 500

function newLane(id: string, config: SimConfig, every: number): Lane {
  const strategy = getStrategy(id)
  strategy.reset?.()
  return {
    strategy,
    shoe: new LocalShoe({ decks: config.rules.decks, penetration: config.rules.penetration, seed: config.seed }),
    counter: strategy.countSystem === 'hilo' ? new HiLoCounter('trunc') : null,
    w: new Welford(),
    diff: null,
    totalInitialBet: 0, totalWagered: 0, net: 0, maxBet: 0,
    bankroll: config.startingBankroll, minBankroll: config.startingBankroll, ruinedAtHand: null,
    outcomes: { wins: 0, losses: 0, pushes: 0, blackjacks: 0, busts: 0, surrenders: 0 },
    series: new SeriesSampler(every, config.startingBankroll),
    lastResult: null, lastNet: null, lastBet: null,
  }
}

const clampBet = (b: number, l: TableLimits): number =>
  !(b >= l.min) ? l.min : b > l.max ? l.max : b

/**
 * Play one round for a strategy on a shoe (between-rounds reshuffle included). Exported for tests
 * and for invariant checks; `bankroll` null = unlimited (Lab, decision D5).
 */
export function playRound(
  strategy: Strategy, shoe: LocalShoe, counter: HiLoCounter | null, rules: RulesConfig,
  bet: { limits: TableLimits; baseUnit: number; lastResult: LastResult; lastNet: number | null; lastBet: number | null },
): LaneRound {
  // Cut card: checked between rounds only.
  if (shoe.needsReshuffle()) {
    shoe.reshuffleSync()
    counter?.reset()
  }
  const count: CountSnapshot = counter ? counter.snapshot(shoe.remaining()) : NO_COUNT
  const amount = clampBet(
    strategy.bet({ rules, limits: bet.limits, count, bankroll: null, baseUnit: bet.baseUnit,
      lastResult: bet.lastResult, lastNet: bet.lastNet, lastBet: bet.lastBet }),
    bet.limits,
  )
  let s = step(createRound(rules), { type: 'bet', amount })
  let onTable = 0
  for (;;) {
    if (s.cardsNeeded > 0) {
      const cs = shoe.drawWithRefill(s.cardsNeeded, onTable)
      onTable += cs.length
      s = step(s, { type: 'cards', cards: cs })
      continue
    }
    if (s.phase === 'settled') break
    const c = counter ? counter.snapshotWith(visibleCards(s), shoe.remaining()) : NO_COUNT
    const ctx = decisionContext(s, c, null)
    if (!ctx) throw new Error(`Simulator stuck in phase ${s.phase}`)
    const action = strategy.decide(ctx)
    const next = step(s, { type: 'action', action })
    if (next === s) throw new Error(`Strategy '${strategy.id}' chose an illegal action '${action}'`)
    s = next
  }
  const result = s.result!
  counter?.seeAll(result.cardsSeen)
  return { bet: amount, net: result.net, wagered: result.wagered, result }
}

/** Validate a config; returns problems (empty = OK). */
export function validateSimConfig(c: SimConfig): string[] {
  const out = validateRules(c.rules)
  if (!c.strategyIds.length) out.push('pick at least one strategy')
  if (!(Number.isInteger(c.hands) && c.hands >= 0)) out.push('hands must be a non-negative integer')
  if (!(c.baseUnit > 0)) out.push('baseUnit must be positive')
  if (!(c.limits.min > 0 && c.limits.max >= c.limits.min)) out.push('limits must satisfy 0 < min <= max')
  return out
}

function laneStats(l: Lane, hands: number): SimStats {
  const ev = hands > 0 ? l.net / hands : 0
  return {
    hands,
    totalInitialBet: l.totalInitialBet,
    totalWagered: l.totalWagered,
    net: l.net,
    evPerHand: ev,
    sd: l.w.sd(),
    ci95: ci95(ev, l.w.sd(), hands),
    houseEdge: l.totalInitialBet > 0 ? -l.net / l.totalInitialBet : 0,
    evPerUnitWagered: l.totalWagered > 0 ? l.net / l.totalWagered : 0,
    avgBet: hands > 0 ? l.totalInitialBet / hands : 0,
    maxBet: l.maxBet,
    bankrollSeries: l.series.finish(hands, l.bankroll),
    seriesEvery: l.series.every,
    finalBankroll: l.bankroll,
    minBankroll: l.minBankroll,
    ruinedAtHand: l.ruinedAtHand,
    outcomes: { ...l.outcomes },
    extras: { ...(l.strategy.report?.() ?? {}), ...(l.shoe.refills > 0 ? { shoeRefills: l.shoe.refills } : {}) },
  }
}

const progressOf = (lanes: Lane[], done: number): StrategyProgress[] =>
  lanes.map((l) => ({ strategyId: l.strategy.id, hands: done, evPerHand: done > 0 ? l.net / done : 0 }))

/**
 * Run a Strategy Lab simulation. Deterministic: the same config gives the same result apart from
 * `handsPerSecond`. If `hooks.isCancelled()` turns true the run stops early and the result covers
 * the rounds completed so far (`hands` < config.hands). Throws on an invalid config.
 */
export function runSimulation(config: SimConfig, hooks: SimHooks = {}): SimResult {
  const problems = validateSimConfig(config)
  if (problems.length) throw new Error(`Invalid simulation config: ${problems.join('; ')}`)
  const now = hooks.now
  const t0 = now ? now() : 0
  let lastEmit = t0
  const total = config.hands
  const every = seriesStride(total, config.seriesPoints || DEFAULT_SERIES_POINTS)
  const lanes = config.strategyIds.map((id) => newLane(id, config, every))
  for (let k = 1; k < lanes.length; k++) lanes[k].diff = new Welford()
  const rules = config.rules
  const nets = new Float64Array(lanes.length)

  let done = 0
  for (let i = 1; i <= total; i++) {
    for (let k = 0; k < lanes.length; k++) {
      const l = lanes[k]
      const r = playRound(l.strategy, l.shoe, l.counter, rules, {
        limits: config.limits, baseUnit: config.baseUnit, lastResult: l.lastResult, lastNet: l.lastNet, lastBet: l.lastBet,
      })
      const net = r.net
      nets[k] = net
      l.w.add(net)
      l.net += net
      l.totalInitialBet += r.bet
      l.totalWagered += r.wagered
      if (r.bet > l.maxBet) l.maxBet = r.bet
      l.bankroll += net
      if (l.bankroll < l.minBankroll) l.minBankroll = l.bankroll
      if (l.ruinedAtHand === null && l.bankroll <= 0) l.ruinedAtHand = i
      l.series.add(i, l.bankroll)
      for (const h of r.result.hands) {
        switch (h.outcome) {
          case 'win': l.outcomes.wins++; break
          case 'loss': l.outcomes.losses++; break
          case 'push': l.outcomes.pushes++; break
          case 'blackjack': l.outcomes.blackjacks++; break
          case 'bust': l.outcomes.busts++; break
          case 'surrender': l.outcomes.surrenders++; break
        }
      }
      l.lastResult = net > 0 ? 'win' : net < 0 ? 'loss' : 'push'
      l.lastNet = net
      l.lastBet = r.bet
    }
    for (let k = 1; k < lanes.length; k++) lanes[k].diff!.add(nets[k] - nets[0])
    done = i

    if (i % CHECK_EVERY === 0 && i < total) {
      if (hooks.isCancelled?.()) break
      if (hooks.onProgress) {
        if (now) {
          const t = now()
          if (t - lastEmit >= PROGRESS_INTERVAL_MS) { lastEmit = t; hooks.onProgress(i, total, progressOf(lanes, i)) }
        } else if (i % (CHECK_EVERY * 64) === 0) {
          hooks.onProgress(i, total, progressOf(lanes, i))
        }
      }
    }
  }
  hooks.onProgress?.(done, total, progressOf(lanes, done))

  const stats = lanes.map((l) => laneStats(l, done))
  const perStrategy: StrategyResult[] = lanes.map((l, k) => ({
    strategyId: l.strategy.id, strategyName: l.strategy.name, ...stats[k],
  }))
  const comparisons: PairedComparison[] = lanes.slice(1).map((l) => ({
    strategyId: l.strategy.id,
    baselineId: lanes[0].strategy.id,
    meanDiff: l.diff!.mean,
    ci95: l.diff!.ci95(),
  }))
  const elapsed = now ? now() - t0 : 0
  return {
    ...stats[0],
    config,
    perStrategy,
    comparisons,
    handsPerSecond: elapsed > 0 ? (done * lanes.length * 1000) / elapsed : 0,
  }
}
