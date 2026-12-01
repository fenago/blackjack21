// @vitest-environment node
import type { SimConfig } from '@/types'
import { DEFAULT_LIMITS, DEFAULT_RULES } from '@/types'
import { playRound, runSimulation, PROGRESS_INTERVAL_MS } from '@/sim/runner'
import { LocalShoe } from '@/shoe'
import { getStrategy } from '@/strategies'
import { Welford, ci95, seriesStride, SeriesSampler } from '@/sim/stats'

const cfg = (patch: Partial<SimConfig> = {}): SimConfig => ({
  rules: DEFAULT_RULES, strategyIds: ['basic-flat'], hands: 5_000, seed: 21,
  startingBankroll: 1000, baseUnit: 1, limits: DEFAULT_LIMITS, seriesPoints: 500, ...patch,
})

describe('stats', () => {
  it('Welford matches the two-pass mean and sample variance', () => {
    const xs = [1, -1, 1.5, 0, -2, 2, 1, -1, 0, 0.5]
    const w = new Welford()
    xs.forEach((x) => w.add(x))
    const mean = xs.reduce((a, b) => a + b, 0) / xs.length
    const v = xs.reduce((a, b) => a + (b - mean) ** 2, 0) / (xs.length - 1)
    expect(w.mean).toBeCloseTo(mean, 12)
    expect(w.variance()).toBeCloseTo(v, 12)
    const [lo, hi] = w.ci95()
    expect(hi - lo).toBeCloseTo((2 * 1.96 * Math.sqrt(v)) / Math.sqrt(xs.length), 12)
    expect(ci95(3, 1, 1)).toEqual([3, 3])
  })

  it('bankroll series never exceeds the point budget and ends on the final value', () => {
    for (const [hands, points] of [[1, 500], [499, 500], [500, 500], [1001, 500], [1_000_000, 500], [7, 2], [10, 3]]) {
      const every = seriesStride(hands, points)
      const s = new SeriesSampler(every, 0)
      for (let i = 1; i <= hands; i++) s.add(i, i)
      const v = s.finish(hands, hands)
      expect(v.length).toBeLessThanOrEqual(points)
      expect(v[0]).toBe(0)
      expect(v[v.length - 1]).toBe(hands)
    }
  })
})

describe('runSimulation', () => {
  it('is deterministic: same config -> identical result', () => {
    const c = cfg({ strategyIds: ['basic-flat', 'hilo-1-8', 'never-bust', 'basic-martingale'] })
    expect(runSimulation(c)).toEqual(runSimulation(c))
  })

  it('a different seed gives different results', () => {
    expect(runSimulation(cfg()).net).not.toBe(runSimulation(cfg({ seed: 22 })).net)
  })

  it('fills SimResult consistently (baseline mirror, comparisons, series, outcomes)', () => {
    const r = runSimulation(cfg({ strategyIds: ['basic-flat', 'mimic-dealer', 'hilo-1-8'], hands: 20_000, seriesPoints: 100 }))
    expect(r.perStrategy.map((p) => p.strategyId)).toEqual(['basic-flat', 'mimic-dealer', 'hilo-1-8'])
    const { strategyId: _a, strategyName: _b, ...base } = r.perStrategy[0]
    expect(_a).toBe('basic-flat')
    expect(_b.length).toBeGreaterThan(0)
    for (const [k, v] of Object.entries(base)) expect(r[k as keyof typeof r]).toEqual(v)
    expect(r.comparisons.map((c) => c.strategyId)).toEqual(['mimic-dealer', 'hilo-1-8'])
    for (const c of r.comparisons) {
      const s = r.perStrategy.find((p) => p.strategyId === c.strategyId)!
      expect(c.meanDiff).toBeCloseTo(s.evPerHand - r.evPerHand, 9)
      expect(c.ci95[0]).toBeLessThan(c.meanDiff)
      expect(c.ci95[1]).toBeGreaterThan(c.meanDiff)
    }
    for (const p of r.perStrategy) {
      expect(p.hands).toBe(20_000)
      expect(p.bankrollSeries.length).toBeLessThanOrEqual(100)
      expect(p.bankrollSeries[0]).toBe(1000)
      expect(p.bankrollSeries.at(-1)).toBeCloseTo(p.finalBankroll, 9)
      expect(p.finalBankroll).toBeCloseTo(1000 + p.net, 9)
      expect(p.evPerHand).toBeCloseTo(p.net / p.hands, 12)
      expect(p.houseEdge).toBeCloseTo(-p.net / p.totalInitialBet, 12)
      expect(p.totalWagered).toBeGreaterThanOrEqual(p.totalInitialBet)
      const o = p.outcomes
      expect(o.wins + o.losses + o.pushes + o.blackjacks + o.busts + o.surrenders).toBeGreaterThanOrEqual(20_000)
    }
    expect(JSON.parse(JSON.stringify(r))).toEqual(r) // structured-clone safe plain data
  })

  it('basic-flat surrenders only under late surrender, about 2-6% of rounds', () => {
    const off = runSimulation(cfg({ hands: 50_000 })).perStrategy[0]
    const on = runSimulation(cfg({ hands: 50_000, rules: { ...DEFAULT_RULES, surrender: 'late' } })).perStrategy[0]
    expect(off.outcomes.surrenders).toBe(0)
    expect(on.outcomes.surrenders).toBeGreaterThan(50_000 * 0.02) // ~3-4% of rounds (15/16 v 9-A)
    expect(on.outcomes.surrenders).toBeLessThan(50_000 * 0.06)
  })

  it('I-2: Mimic never doubles or splits; I-3: Never Bust never busts', () => {
    const r = runSimulation(cfg({ strategyIds: ['mimic-dealer', 'never-bust'], hands: 50_000 }))
    const [mimic, nb] = r.perStrategy
    expect(mimic.totalWagered).toBe(mimic.totalInitialBet)
    expect(nb.outcomes.busts).toBe(0)
    expect(mimic.outcomes.busts).toBeGreaterThan(0)
  })

  it('throttles progress to <= 10 per second (injected clock) and ends with a final call', () => {
    let t = 0
    const calls: [number, number][] = []
    runSimulation(cfg({ hands: 60_000, strategyIds: ['basic-flat', 'never-bust'] }), {
      now: () => (t += 30),
      onProgress: (done, total, partial) => {
        calls.push([done, t])
        expect(total).toBe(60_000)
        expect(partial.map((p) => p.strategyId)).toEqual(['basic-flat', 'never-bust'])
      },
    })
    for (let i = 1; i < calls.length - 1; i++) expect(calls[i][1] - calls[i - 1][1]).toBeGreaterThanOrEqual(PROGRESS_INTERVAL_MS)
    expect(calls.length).toBeGreaterThan(5)
    expect(calls.at(-1)![0]).toBe(60_000)
  })

  it('stops early when cancelled and reports the rounds done', () => {
    let checks = 0
    const r = runSimulation(cfg({ hands: 100_000 }), { isCancelled: () => ++checks >= 3 })
    expect(r.hands).toBe(3 * 1024)
  })

  it('measures handsPerSecond from the injected clock', () => {
    let t = 0
    const r = runSimulation(cfg({ hands: 2048, strategyIds: ['basic-flat', 'never-bust'] }), { now: () => (t += 1000) })
    expect(r.handsPerSecond).toBeGreaterThan(0)
  })

  it('rejects invalid configs with a readable message', () => {
    expect(() => runSimulation(cfg({ strategyIds: [] }))).toThrow(/at least one strategy/)
    expect(() => runSimulation(cfg({ rules: { ...DEFAULT_RULES, penetration: 0.99 } }))).toThrow(/penetration/)
    expect(() => runSimulation(cfg({ strategyIds: ['nope'] }))).toThrow(/Unknown strategy/)
  })

  it('handles zero hands', () => {
    const r = runSimulation(cfg({ hands: 0 }))
    expect(r).toMatchObject({ hands: 0, net: 0, evPerHand: 0, bankrollSeries: [1000] })
  })

  it('1-deck, 90% penetration runs without dealing table cards twice (safety net may fire)', () => {
    const r = runSimulation(cfg({ rules: { ...DEFAULT_RULES, decks: 1, penetration: 0.9 }, hands: 20_000 }))
    expect(r.hands).toBe(20_000)
  })
})

describe('cut card', () => {
  it('reshuffles only between rounds: a round that crosses the cut card finishes from the same shoe', () => {
    const shoe = new LocalShoe({ decks: 6, penetration: 0.75, seed: 4 })
    const s = getStrategy('basic-flat')
    let crossedMidRound = 0
    let reshuffles = 0
    for (let i = 0; i < 5_000; i++) {
      const due = shoe.needsReshuffle()
      const idx = shoe.currentShoeIndex()
      const x = playRound(s, shoe, null, DEFAULT_RULES, { limits: DEFAULT_LIMITS, baseUnit: 1, lastResult: null, lastNet: null, lastBet: null })
      // the shoe index changes only via the between-rounds check at the start of the round
      expect(shoe.currentShoeIndex()).toBe(idx + (due ? 1 : 0))
      if (due) reshuffles++
      const dealtAfter = shoe.dealtCount()
      if (!due && dealtAfter >= 234 && dealtAfter - x.result.cardsSeen.length < 234) crossedMidRound++
    }
    expect(reshuffles).toBeGreaterThan(50)
    expect(crossedMidRound).toBeGreaterThan(50) // the cut card was reached mid-round many times
  })
})
