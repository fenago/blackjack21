// @vitest-environment node
import type { Action, Rank } from '@/types'
import { CHART_H17, CHART_S17, UPCARDS, chartLookup, type Chart, type ChartCell, type LookupHand } from '@/strategies'
import { rules } from '../helpers'

const CELLS: ChartCell[] = ['H', 'S', 'D', 'Ds', 'P', 'Ph', 'Rh', 'Rs', 'Rp']

/** Independent statement of strategies.json common.chartLookup.collapse. */
function expected(cell: ChartCell, f: { canDouble: boolean; canSurrender: boolean; das: boolean }): Action {
  const table: Record<ChartCell, Action> = {
    H: 'hit', S: 'stand',
    D: f.canDouble ? 'double' : 'hit',
    Ds: f.canDouble ? 'double' : 'stand',
    P: 'split',
    Ph: f.das ? 'split' : 'hit',
    Rh: f.canSurrender ? 'surrender' : 'hit',
    Rs: f.canSurrender ? 'surrender' : 'stand',
    Rp: f.canSurrender ? 'surrender' : 'split',
  }
  return table[cell]
}

const FLAGS = [false, true].flatMap((canDouble) => [false, true].flatMap((canSurrender) => [false, true].map((das) => ({ canDouble, canSurrender, das }))))

describe.each([['S17', CHART_S17, false], ['H17', CHART_H17, true]] as const)('%s chart', (_n, chart: Chart, h17: boolean) => {
  it('has 10 upcard columns in 2..10,A order and only valid cells', () => {
    expect(chart.dealerUpcards).toEqual(UPCARDS)
    for (const t of [chart.hard, chart.soft, chart.pairs]) {
      for (const row of Object.values(t)) {
        expect(row).toHaveLength(10)
        for (const c of row) expect(CELLS).toContain(c)
      }
    }
    expect(Object.keys(chart.hard).map(Number).sort((a, b) => a - b)).toEqual([5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21])
    expect(Object.keys(chart.soft).map(Number).sort((a, b) => a - b)).toEqual([13, 14, 15, 16, 17, 18, 19, 20, 21])
    expect(Object.keys(chart.pairs).sort()).toEqual(['10', '2', '3', '4', '5', '6', '7', '8', '9', 'A'])
  })

  const cases: [string, string, number][] = []
  for (const table of ['hard', 'soft', 'pairs'] as const) for (const row of Object.keys(chart[table])) for (let col = 0; col < 10; col++) cases.push([table, row, col])

  it(`looks up every cell (${cases.length} cells x 8 flag combinations) and collapses it`, () => {
    let checked = 0
    for (const [table, row, col] of cases) {
      const cell = chart[table as 'hard'][row][col]
      for (const f of FLAGS) {
        const h: LookupHand =
          table === 'pairs' ? { total: row === 'A' ? 12 : Number(row) * 2, soft: row === 'A', pairRank: row as Rank, canSplit: true, canDouble: f.canDouble, canSurrender: f.canSurrender }
          : { total: Number(row), soft: table === 'soft', pairRank: null, canSplit: false, canDouble: f.canDouble, canSurrender: f.canSurrender }
        const r = rules({ dealerHitsSoft17: h17, doubleAfterSplit: f.das })
        const look = chartLookup(h, UPCARDS[col], r)
        expect(look).toMatchObject({ table, row, cell, upcard: UPCARDS[col], chartId: chart.id })
        expect(look.action).toBe(expected(cell, f))
        checked++
      }
    }
    expect(checked).toBe(cases.length * 8)
  })
})

describe('lookup order', () => {
  const r = rules()
  const base = { canDouble: true, canSurrender: false }
  it('pair that cannot be split is played by its total (8,8 -> hard 16; A,A -> soft 12 hits)', () => {
    expect(chartLookup({ ...base, total: 16, soft: false, pairRank: '8', canSplit: false }, '10', r)).toMatchObject({ table: 'hard', row: '16', action: 'hit' })
    expect(chartLookup({ ...base, total: 12, soft: true, pairRank: 'A', canSplit: false }, '6', r)).toMatchObject({ table: 'soft12', action: 'hit' })
  })
  it('hard 4 (2,2 unsplittable) uses row 5', () => {
    expect(chartLookup({ ...base, total: 4, soft: false, pairRank: '2', canSplit: false }, '5', r)).toMatchObject({ table: 'hard', row: '5', action: 'hit' })
  })
  it('a pair cell that is not P (5,5 vs 6 = D) still applies', () => {
    expect(chartLookup({ ...base, total: 10, soft: false, pairRank: '5', canSplit: true }, '6', r).action).toBe('double')
  })
  it('three-card soft 18 vs 3 collapses Ds to stand (rules-spec section 8 example)', () => {
    expect(chartLookup({ total: 18, soft: true, pairRank: null, canSplit: false, canDouble: false, canSurrender: false }, '3', r).action).toBe('stand')
  })
})

describe('S17 vs H17 charts differ only in the published H17 modifications', () => {
  it('lists exactly the 6 changed cells', () => {
    const diffs: string[] = []
    for (const t of ['hard', 'soft', 'pairs'] as const)
      for (const row of Object.keys(CHART_S17[t]))
        CHART_S17[t][row].forEach((c, i) => { if (CHART_H17[t][row][i] !== c) diffs.push(`${t} ${row} v ${UPCARDS[i]}: ${c}->${CHART_H17[t][row][i]}`) })
    expect(diffs.sort()).toEqual([
      'hard 11 v A: H->D', 'hard 15 v A: H->Rh', 'hard 17 v A: S->Rs',
      'pairs 8 v A: P->Rp', 'soft 18 v 2: S->Ds', 'soft 19 v 6: S->Ds',
    ].sort())
  })
})
