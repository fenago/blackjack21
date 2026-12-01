// @vitest-environment node
/**
 * Quick seeded statistical smoke test (runs in `npm test`, ~2 s). 200k rounds cannot grade fine
 * rule effects (CI half-width ~0.5 pp) but catches gross payout, doubling, dealer or split bugs.
 */
import { DEFAULT_LIMITS, DEFAULT_RULES } from '@/types'
import { runSimulation } from '@/sim/runner'
import { BENCH, grade } from './benchmarks'

describe('statistical smoke test (200k rounds, seed 21)', () => {
  const r = runSimulation({
    rules: DEFAULT_RULES, strategyIds: ['basic-flat', 'never-bust', 'mimic-dealer'], hands: 200_000, seed: 21,
    startingBankroll: 1000, baseUnit: 1, limits: DEFAULT_LIMITS, seriesPoints: 500,
  })
  const [basic, nb, mimic] = r.perStrategy

  it('basic-flat house edge is within the benchmark tolerance of 0.40%', () => {
    const g = grade(basic, BENCH.basicS17)
    expect(g.pass, g.line).toBe(true)
  })

  it('basic-flat SD per round is in the expected 1.12-1.17 band', () => {
    expect(basic.sd).toBeGreaterThan(1.12)
    expect(basic.sd).toBeLessThan(1.17)
  })

  it('Never Bust and Mimic the Dealer are within tolerance and clearly worse than basic', () => {
    const a = grade(nb, BENCH.neverBust)
    const b = grade(mimic, BENCH.mimic)
    expect(a.pass, a.line).toBe(true)
    expect(b.pass, b.line).toBe(true)
    expect(r.comparisons.every((c) => c.ci95[1] < 0)).toBe(true) // paired: both significantly below basic
  })

  it('natural frequency is strategy-independent (I-4)', () => {
    const p = basic.outcomes.blackjacks / basic.hands
    expect(p).toBeGreaterThan(0.042)
    expect(p).toBeLessThan(0.050)
    // identical shoes, identical first two cards of every round until play diverges: close counts
    expect(Math.abs(nb.outcomes.blackjacks - basic.outcomes.blackjacks) / basic.outcomes.blackjacks).toBeLessThan(0.03)
  })
})
