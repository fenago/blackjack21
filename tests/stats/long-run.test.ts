// @vitest-environment node
/**
 * Long statistical run and performance measurement. Skipped in `npm test`; run on demand:
 *   BJ21_LONG=1 npx vitest run tests/stats/long-run.test.ts
 *   BJ21_LONG=1 BJ21_LONG_HANDS=10000000 npx vitest run tests/stats/long-run.test.ts   (benchmark gate)
 * Prints one line per graded benchmark (docs/strategy/benchmarks.md section 6).
 */
import type { LastResult, RulesConfig, SimConfig } from '@/types'
import { DEFAULT_LIMITS, DEFAULT_RULES, PLAY_DEFAULT_RULES } from '@/types'
import { playRound, runSimulation } from '@/sim/runner'
import { LocalShoe } from '@/shoe'
import { getStrategy } from '@/strategies'
import { BENCH, grade } from './benchmarks'

const LONG = process.env.BJ21_LONG === '1'
const N = Number(process.env.BJ21_LONG_HANDS ?? 2_000_000)
const out = (s: string) => process.stdout.write(`[long-run] ${s}\n`)

const cfg = (rules: RulesConfig, strategyIds: string[], hands: number, seed = 21): SimConfig => ({
  rules, strategyIds, hands, seed, startingBankroll: 1000, baseUnit: 1, limits: DEFAULT_LIMITS, seriesPoints: 500,
})
const now = () => performance.now()

describe.runIf(LONG)(`long run (${N.toLocaleString('en-US')} rounds per strategy)`, () => {
  it('performance: 1M rounds x 4 strategies in lockstep', () => {
    const t = now()
    const r = runSimulation(cfg(DEFAULT_RULES, ['basic-flat', 'hilo-1-8', 'never-bust', 'basic-martingale'], 1_000_000), { now })
    const s = (now() - t) / 1000
    out(`perf: 4,000,000 rounds in ${s.toFixed(2)} s (${Math.round(r.handsPerSecond).toLocaleString('en-US')} rounds/s)`)
    expect(s).toBeLessThan(60)
  }, 120_000)

  it('default rules: basic-flat, never-bust, mimic-dealer, hilo-1-8, basic-martingale', () => {
    const r = runSimulation(cfg(DEFAULT_RULES, ['basic-flat', 'never-bust', 'mimic-dealer', 'hilo-1-8', 'basic-martingale'], N), { now })
    const [basic, nb, mimic, hilo, mart] = r.perStrategy
    const g = [grade(basic, BENCH.basicS17), grade(nb, BENCH.neverBust), grade(mimic, BENCH.mimic)]
    g.forEach((x) => out(x.line))
    const pc = (x: number) => `${(x * 100).toFixed(3)}%`
    out(`hilo-1-8: EV/round ${pc(hilo.evPerHand)} [${pc(hilo.ci95[0])}, ${pc(hilo.ci95[1])}], EV/unit wagered ${pc(hilo.evPerUnitWagered)}, avg bet ${hilo.avgBet.toFixed(3)}, SD ${hilo.sd.toFixed(3)}`)
    const d = r.comparisons.find((c) => c.strategyId === 'hilo-1-8')!
    out(`hilo-1-8 minus basic-flat (paired): ${pc(d.meanDiff)} [${pc(d.ci95[0])}, ${pc(d.ci95[1])}]`)
    out(`basic-martingale: EV/unit wagered ${pc(mart.evPerUnitWagered)} vs basic ${pc(basic.evPerUnitWagered)}, avg bet ${mart.avgBet.toFixed(2)}, max bet ${mart.maxBet}, busted progressions ${mart.extras.progressionBusts}`)
    out(`SD: basic ${basic.sd.toFixed(4)}, never-bust ${nb.sd.toFixed(4)}, mimic ${mimic.sd.toFixed(4)}; natural rate ${(basic.outcomes.blackjacks / basic.hands * 100).toFixed(3)}%`)
    out(`elapsed ${(5 * N / r.handsPerSecond).toFixed(1)} s`)
    for (const x of g) expect(x.pass, x.line).toBe(true)
    expect(basic.sd).toBeGreaterThan(1.12)
    expect(basic.sd).toBeLessThan(1.17)
  }, 1_200_000)

  it('basic-martingale EV per unit wagered matches basic-flat (ratio-estimator CI, benchmarks.md section 6)', () => {
    const r = runSimulation(cfg(DEFAULT_RULES, ['basic-flat'], N))
    const basicRho = r.perStrategy[0].evPerUnitWagered
    const s = getStrategy('basic-martingale')
    const shoe = new LocalShoe({ decks: 6, penetration: 0.75, seed: 21 })
    let last: { lastResult: LastResult; lastNet: number | null; lastBet: number | null } = { lastResult: null, lastNet: null, lastBet: null }
    // online moments: var(r - rho w) = var(r) - 2 rho cov(r, w) + rho^2 var(w)
    let sr = 0, sw = 0, srr = 0, sww = 0, srw = 0
    for (let i = 0; i < N; i++) {
      const x = playRound(s, shoe, null, DEFAULT_RULES, { limits: DEFAULT_LIMITS, baseUnit: 1, ...last })
      sr += x.net; sw += x.wagered; srr += x.net * x.net; sww += x.wagered * x.wagered; srw += x.net * x.wagered
      last = { lastResult: x.net > 0 ? 'win' : x.net < 0 ? 'loss' : 'push', lastNet: x.net, lastBet: x.bet }
    }
    const rho = sr / sw
    const mr = sr / N, mw = sw / N
    const v = (srr / N - mr * mr) - 2 * rho * (srw / N - mr * mw) + rho * rho * (sww / N - mw * mw)
    const se = Math.sqrt((v * N) / (N - 1)) / (mw * Math.sqrt(N))
    const lo = rho - 1.96 * se, hi = rho + 1.96 * se
    const pass = basicRho >= lo && basicRho <= hi
    out(`${pass ? 'PASS' : 'FAIL'} basic-martingale EV/unit wagered ${(rho * 100).toFixed(3)}% [${(lo * 100).toFixed(3)}%, ${(hi * 100).toFixed(3)}%] contains basic-flat ${(basicRho * 100).toFixed(3)}%`)
    expect(pass).toBe(true)
  }, 1_200_000)

  it('H17 and 6:5 presets: basic-flat', () => {
    const h17 = runSimulation(cfg({ ...DEFAULT_RULES, dealerHitsSoft17: true }, ['basic-flat'], N, 22))
    const r65 = runSimulation(cfg({ ...DEFAULT_RULES, blackjackPays: 1.2 }, ['basic-flat'], N, 23))
    const a = grade(h17.perStrategy[0], BENCH.basicH17)
    const b = grade(r65.perStrategy[0], BENCH.basic65)
    out(a.line)
    out(b.line)
    expect(a.pass, a.line).toBe(true)
    expect(b.pass, b.line).toBe(true)
  }, 1_200_000)

  it('late-surrender preset (6d-s17-das-ls-32): basic-flat', () => {
    // Ungraded until Vance publishes the LS benchmark in benchmarks.md (expected ~0.33-0.36%).
    const p = runSimulation(cfg(PLAY_DEFAULT_RULES, ['basic-flat'], N, 24), { now }).perStrategy[0]
    const pc = (x: number) => `${(x * 100).toFixed(3)}%`
    const half = (1.96 * p.sd) / Math.sqrt(p.hands)
    out(`basic-flat 6d S17 DAS LS 3:2 (seed 24): HE ${pc(p.houseEdge)} +/- ${pc(half)} (95% CI), SD ${p.sd.toFixed(4)}, ` +
      `surrender rate ${pc(p.outcomes.surrenders / p.hands)}, n ${p.hands.toLocaleString('en-US')}`)
    expect(p.outcomes.surrenders).toBeGreaterThan(0)
    expect(p.houseEdge).toBeGreaterThan(0.002)
    expect(p.houseEdge).toBeLessThan(0.005)
  }, 1_200_000)
})

describe.skipIf(LONG)('long run', () => {
  it.skip('set BJ21_LONG=1 to run the long statistical checks', () => {})
})
