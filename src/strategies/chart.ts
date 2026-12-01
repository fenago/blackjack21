/**
 * Basic-strategy chart lookup over Vance's JSON (data/strategy/*.json) with the collapse rules
 * from strategies.json `common.chartLookup`.
 *
 * Lookup order: pairs (if splittable and a split is allowed) -> soft (soft 13+) -> soft 12 = H ->
 * hard (hard 4 uses row 5).
 */
import type { Action, HandView, Rank, RulesConfig } from '@/types'
import { rankOfCode } from '@/engine/hand'
import s17 from '@data/strategy/multi-deck-s17-das.json'
import h17 from '@data/strategy/multi-deck-h17-das.json'

/** Cell codes used in the charts. */
export type ChartCell = 'H' | 'S' | 'D' | 'Ds' | 'P' | 'Ph' | 'Rh' | 'Rs' | 'Rp'

export interface Chart {
  id: string
  name: string
  dealerUpcards: Rank[]
  hard: Record<string, ChartCell[]>
  soft: Record<string, ChartCell[]>
  pairs: Record<string, ChartCell[]>
}

export const CHART_S17 = s17 as unknown as Chart
export const CHART_H17 = h17 as unknown as Chart

/** Chart for the table's soft-17 rule (S17 chart also serves 6:5). */
export const chartFor = (r: RulesConfig): Chart => (r.dealerHitsSoft17 ? CHART_H17 : CHART_S17)

/** Column order of every chart row. */
export const UPCARDS: readonly Rank[] = ['2', '3', '4', '5', '6', '7', '8', '9', '10', 'A']

export type ChartTable = 'pairs' | 'soft' | 'hard' | 'soft12'

/** Where a decision was found in the chart and what it collapses to. */
export interface ChartLookup {
  chartId: string
  table: ChartTable
  /** Row key, e.g. '16' (hard 16), '18' (soft 18), '8' (pair of 8s), '12' (soft 12). */
  row: string
  upcard: Rank
  /** Raw cell before collapse ('H' for soft 12, which has no row). */
  cell: ChartCell
  /** Action after collapsing for what is legal right now. */
  action: Action
}

/** Minimal hand information the lookup needs (a HandView satisfies it). */
export type LookupHand = Pick<HandView, 'total' | 'soft' | 'pairRank' | 'canDouble' | 'canSplit' | 'canSurrender'>

/** Collapse a chart cell to a legal action (strategies.json common.chartLookup.collapse). */
export function collapse(cell: ChartCell, h: LookupHand, r: RulesConfig): Action {
  switch (cell) {
    case 'H': return 'hit'
    case 'S': return 'stand'
    case 'D': return h.canDouble ? 'double' : 'hit'
    case 'Ds': return h.canDouble ? 'double' : 'stand'
    case 'P': return 'split' // only reached from the pairs table when canSplit
    case 'Ph': return r.doubleAfterSplit ? 'split' : 'hit'
    case 'Rh': return h.canSurrender ? 'surrender' : 'hit'
    case 'Rs': return h.canSurrender ? 'surrender' : 'stand'
    case 'Rp': return h.canSurrender ? 'surrender' : 'split'
  }
}

/** Full lookup with provenance (used by the coach to explain the move). */
export function chartLookup(h: LookupHand, upcard: Rank, r: RulesConfig, chart: Chart = chartFor(r)): ChartLookup {
  const col = UPCARDS.indexOf(upcard)
  let table: ChartTable
  let row: string
  let cell: ChartCell
  if (h.pairRank !== null && h.canSplit) {
    table = 'pairs'; row = h.pairRank; cell = chart.pairs[row][col]
  } else if (h.soft && h.total >= 13) {
    table = 'soft'; row = String(h.total); cell = chart.soft[row][col]
  } else if (h.soft) {
    table = 'soft12'; row = String(h.total); cell = 'H'
  } else {
    table = 'hard'; row = String(Math.max(h.total, 5)); cell = chart.hard[row][col]
  }
  return { chartId: chart.id, table, row, upcard, cell, action: collapse(cell, h, r) }
}

/** Basic-strategy action for a hand against a dealer upcard. */
export function chartAction(h: LookupHand, dealerUp: { code: string }, r: RulesConfig): Action {
  return chartLookup(h, rankOfCode(dealerUp.code), r).action
}
