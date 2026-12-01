import { describe, expect, it } from 'vitest'
import type { StrategyResult } from '@/types'
import { buildVerdict } from '@/ui/lib/verdict'

function r(id: string, name: string, ev: number, half: number): StrategyResult {
  return {
    strategyId: id, strategyName: name, hands: 100_000, totalInitialBet: 1, totalWagered: 1, net: ev * 100_000,
    evPerHand: ev, sd: 1.1, ci95: [ev - half, ev + half], houseEdge: -ev, evPerUnitWagered: ev, avgBet: 1, maxBet: 1,
    bankrollSeries: [], seriesEvery: 1, finalBankroll: 0, minBankroll: 0, ruinedAtHand: null,
    outcomes: { wins: 0, losses: 0, pushes: 0, blackjacks: 0, busts: 0, surrenders: 0 }, extras: {},
  }
}

describe('buildVerdict (Juni templates, AC-LAB-06 honesty)', () => {
  it('says "Too close to call" and names no Best when ranges overlap', () => {
    const v = buildVerdict([r('basic-flat', 'Basic Strategy', -0.005, 0.007), r('hilo-1-8', 'Hi-Lo', 0.001, 0.02)], 10_000)
    expect(v.kind).toBe('close')
    expect(v.bestId).toBeNull()
    expect(v.comparison).toContain('Too close to call')
    expect(v.comparison).toContain('10,000 hands')
    expect(v.confidence).toMatch(/small sample/)
  })
  it('names the clear winner with sign, % and hand count', () => {
    const v = buildVerdict([r('basic-flat', 'Basic Strategy', -0.0048, 0.001), r('hilo-1-8', 'Hi-Lo count', 0.0062, 0.001)], 100_000)
    expect(v.kind).toBe('clear')
    expect(v.bestId).toBe('hilo-1-8')
    expect(v.announcement).toBe(
      "Hi-Lo count did best: +0.62% per hand. Basic Strategy lost −0.48%. (100,000 hands) The 95% ranges of Hi-Lo count and Basic Strategy don't overlap, so this lead is unlikely to be luck.",
    )
    expect(v.ranked.map((x) => x.strategyId)).toEqual(['hilo-1-8', 'basic-flat'])
  })
  it('uses the all-negative template and the Martingale note', () => {
    const v = buildVerdict([r('basic-flat', 'Basic Strategy', -0.0048, 0.001), r('basic-martingale', 'Basic + Martingale', -0.02, 0.001)], 100_000)
    expect(v.kind).toBe('all-negative')
    expect(v.comparison).toContain('Every strategy lost money over 100,000 hands.')
    expect(v.confidence).toContain('Martingale changes how results swing, not the house edge.')
  })
})
