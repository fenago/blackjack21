/**
 * Vance's graded benchmarks (docs/strategy/benchmarks.md) and the pass/fail rule:
 * PASS if |simulated HE - expected HE| <= 1.96 * sd / sqrt(n) + delta.
 */
import type { StrategyResult } from '@/types'

export interface Benchmark { label: string; expectedHE: number; delta: number }

export const BENCH = {
  basicS17: { label: 'basic-flat 6d S17 DAS 3:2', expectedHE: 0.0040, delta: 0.0003 },
  basicH17: { label: 'basic-flat 6d H17 DAS 3:2', expectedHE: 0.0062, delta: 0.0006 },
  basic65: { label: 'basic-flat 6d S17 DAS 6:5', expectedHE: 0.0179, delta: 0.0006 },
  neverBust: { label: 'never-bust 6d S17 DAS 3:2', expectedHE: 0.0391, delta: 0.0025 },
  mimic: { label: 'mimic-dealer 6d S17 DAS 3:2', expectedHE: 0.0548, delta: 0.0025 },
} satisfies Record<string, Benchmark>

export function grade(r: StrategyResult, b: Benchmark) {
  const halfWidth = (1.96 * r.sd) / Math.sqrt(r.hands)
  const diff = r.houseEdge - b.expectedHE
  const pass = Math.abs(diff) <= halfWidth + b.delta
  const pct = (x: number) => `${(x * 100).toFixed(3)}%`
  const line = `${pass ? 'PASS' : 'FAIL'} ${b.label}: HE ${pct(r.houseEdge)} vs ${pct(b.expectedHE)} ` +
    `(diff ${(diff * 100).toFixed(3)} pp, allowed ${((halfWidth + b.delta) * 100).toFixed(3)} pp = CI ${(halfWidth * 100).toFixed(3)} + delta ${(b.delta * 100).toFixed(2)}), ` +
    `SD ${r.sd.toFixed(4)}, n ${r.hands.toLocaleString('en-US')}`
  return { pass, line, halfWidth, diff }
}
