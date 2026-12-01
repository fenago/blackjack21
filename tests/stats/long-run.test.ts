// @vitest-environment node
/**
 * Long statistical run and performance measurement. Skipped in `npm test`; run on demand:
 *   BJ21_LONG=1 npx vitest run tests/stats/long-run.test.ts
 *   BJ21_LONG=1 BJ21_LONG_HANDS=10000000 npx vitest run tests/stats/long-run.test.ts   (benchmark gate)
 * Prints one line per graded benchmark (docs/strategy/benchmarks.md section 6).
 */
import type { RulesConfig, SimConfig } from '@/types'
import { DEFAULT_LIMITS, DEFAULT_RULES } from '@/types'
import { runSimulation } from '@/sim/runner'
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
})

describe.skipIf(LONG)('long run', () => {
  it.skip('set BJ21_LONG=1 to run the long statistical checks', () => {})
})
