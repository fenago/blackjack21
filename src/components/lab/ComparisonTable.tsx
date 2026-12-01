import type { StrategyResult } from '@/types'
import { fmtFixed, fmtInt, fmtPct, fmtSigned } from '@/ui/lib/format'
import { BestBadge } from './StrategyCards'
import { Swatch } from './Swatch'
import { seriesIndex } from './series'
import { EXPLAIN, Term } from './Term'

export function outcomeShares(r: StrategyResult) {
  const o = r.outcomes
  const win = o.wins + o.blackjacks
  const loss = o.losses + o.busts + o.surrenders
  const total = win + loss + o.pushes || 1
  return { win: win / total, loss: loss / total, push: o.pushes / total }
}

const pct1 = (x: number) => `${(x * 100).toFixed(1)}`

/** Comparison table (lab.md 4.7): solid surface, scrolls inside its container on phone, first column sticky. */
export function ComparisonTable({ ranked, strategyIds, bestId, baseUnit }: { ranked: StrategyResult[]; strategyIds: string[]; bestId: string | null; baseUnit: number }) {
  return (
    <div className="surface-solid overflow-x-auto" data-testid="comparison-table">
      <table className="w-full min-w-[760px] border-collapse text-left">
        <caption className="px-5 pt-5 pb-2 text-left text-title-2">Comparison</caption>
        <thead>
          <tr className="h-10 border-b border-border-subtle text-callout text-fg-muted">
            <th scope="col" className="sticky left-0 bg-surface px-5 font-medium">Strategy</th>
            <th scope="col" className="px-3 text-right font-medium"><Term explain={EXPLAIN.ev}>EV per hand</Term></th>
            <th scope="col" className="px-3 text-right font-medium"><Term explain={EXPLAIN.range}>95% range</Term></th>
            <th scope="col" className="px-3 text-right font-medium"><Term explain={EXPLAIN.houseEdge}>House edge</Term></th>
            <th scope="col" className="px-3 text-right font-medium"><Term explain={EXPLAIN.sd}>SD</Term></th>
            <th scope="col" className="px-3 text-right font-medium">Win / Loss / Push %</th>
            <th scope="col" className="px-5 text-right font-medium">Net units</th>
          </tr>
        </thead>
        <tbody className="tabular">
          {ranked.map((r) => {
            const s = outcomeShares(r)
            const best = r.strategyId === bestId
            return (
              <tr key={r.strategyId} className="h-12 border-b border-border-subtle last:border-b-0" style={best ? { boxShadow: 'inset 3px 0 0 var(--accent)' } : undefined}>
                <th scope="row" className="sticky left-0 bg-surface px-5 font-semibold">
                  <span className="inline-flex items-center gap-2">
                    <Swatch index={seriesIndex(strategyIds, r.strategyId)} />
                    {r.strategyName}
                    {best && <BestBadge />}
                  </span>
                </th>
                <td className="px-3 text-right">{fmtPct(r.evPerHand / baseUnit)}</td>
                <td className="px-3 text-right whitespace-nowrap">
                  {fmtPct(r.ci95[0] / baseUnit)} to {fmtPct(r.ci95[1] / baseUnit)}
                </td>
                <td className="px-3 text-right">{fmtFixed(r.houseEdge * 100, 2)}%</td>
                <td className="px-3 text-right">{fmtFixed(r.sd, 2)}</td>
                <td className="px-3 text-right">
                  {pct1(s.win)} / {pct1(s.loss)} / {pct1(s.push)}
                </td>
                <td className="px-5 text-right">{fmtSigned(r.net, 0).replace(/\.0+$/, '')}</td>
              </tr>
            )
          })}
        </tbody>
      </table>
      <p className="sr-only">Hands per strategy: {fmtInt(ranked[0]?.hands ?? 0)}.</p>
    </div>
  )
}
