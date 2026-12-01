import type { StrategyResult } from '@/types'
import { fmtInt, fmtPct } from './format'

/**
 * Lab verdict copy (Juni, docs/ux/flows/lab.md "Verdict templates"; wording to be verified by Vance).
 * Pure: takes per-strategy results, returns plain strings. `**x**` marks bold names/numbers.
 * Honesty rule: a winner ("Best") is named only when the best strategy's 95% range does not
 * overlap the runner-up's. EV is shown "per hand, as % of a 1-unit bet".
 */
export type VerdictKind = 'clear' | 'all-negative' | 'close'

export interface Verdict {
  kind: VerdictKind
  /** Line 1 (title-2). */
  title: string
  /** Line 2 key number, or null for "Too close to call". */
  keyNumber: string | null
  keyPositive: boolean
  /** Line 3, may contain **bold** markers. */
  comparison: string
  /** Line 4 confidence sentence(s). */
  confidence: string
  /** Strategy id that may wear the "Best" badge, or null. */
  bestId: string | null
  /** Results ordered best -> worst. */
  ranked: StrategyResult[]
  /** Plain sentence for the live region (no markers). */
  announcement: string
}

export const rangesOverlap = (a: StrategyResult, b: StrategyResult): boolean =>
  a.ci95[0] <= b.ci95[1] && b.ci95[0] <= a.ci95[1]

/** EV as a fraction of a 1-unit bet. */
export const evFraction = (r: StrategyResult, baseUnit: number): number => r.evPerHand / (baseUnit || 1)

const strip = (s: string) => s.replace(/\*\*/g, '')

export function buildVerdict(results: readonly StrategyResult[], hands: number, baseUnit = 1): Verdict {
  const ranked = [...results].sort((a, b) => b.evPerHand - a.evPerHand)
  const best = ranked[0]
  const second = ranked[1]
  const handsText = fmtInt(hands)
  const ev = (r: StrategyResult) => fmtPct(evFraction(r, baseUnit))
  const hasMartingale = results.some((r) => /martingale/i.test(r.strategyId) || /martingale/i.test(r.strategyName))
  const martingaleNote = hasMartingale ? ' Martingale changes how results swing, not the house edge.' : ''
  const smallSample = hands <= 10_000 ? ` ${handsText} hands is a small sample, so differences are likely noise.` : ''

  if (!best) {
    return {
      kind: 'close', title: 'No results', keyNumber: null, keyPositive: false, comparison: '', confidence: '',
      bestId: null, ranked, announcement: 'No results.',
    }
  }

  const close = second ? rangesOverlap(best, second) : false

  if (close) {
    const comparison =
      hands < 1_000_000
        ? `**Too close to call** after ${handsText} hands. Try 1,000,000 hands for a clearer answer.`
        : `**Too close to call** after ${handsText} hands. The difference is smaller than the random swing.`
    const confidence = `The 95% ranges overlap, so the difference could be luck.${smallSample}${martingaleNote}`
    return {
      kind: 'close', title: 'Too close to call', keyNumber: null, keyPositive: false, comparison, confidence,
      bestId: null, ranked, announcement: `${strip(comparison)} ${confidence}`,
    }
  }

  const bestEv = evFraction(best, baseUnit)
  const confidence = second
    ? `The 95% ranges of ${best.strategyName} and ${second.strategyName} don't overlap, so this lead is unlikely to be luck.${martingaleNote}`
    : martingaleNote.trim()

  if (bestEv <= 0) {
    const comparison = `Every strategy lost money over ${handsText} hands. **${best.strategyName}** lost the least: **${ev(best)}** per hand.`
    return {
      kind: 'all-negative', title: `${best.strategyName} lost the least`, keyNumber: ev(best), keyPositive: false,
      comparison, confidence, bestId: best.strategyId, ranked, announcement: `${strip(comparison)} ${confidence}`,
    }
  }

  const other = second
    ? ` **${second.strategyName}** ${evFraction(second, baseUnit) < 0 ? 'lost' : 'made'} **${ev(second)}**.`
    : ''
  const comparison = `**${best.strategyName}** did best: **${ev(best)}** per hand.${other} (${handsText} hands)`
  return {
    kind: 'clear', title: `${best.strategyName} did best`, keyNumber: ev(best), keyPositive: true,
    comparison, confidence, bestId: best.strategyId, ranked, announcement: `${strip(comparison)} ${confidence}`,
  }
}
