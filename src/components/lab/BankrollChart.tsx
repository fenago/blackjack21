import { Table2 } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { CartesianGrid, Line, LineChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import type { SimResult } from '@/types'
import { Button } from '@/components/ui/button'
import { usePrefs } from '@/ui/hooks/usePrefs'
import { useReducedMotion } from '@/ui/hooks/useReducedMotion'
import { fmtCompact, fmtInt, fmtSignedInt } from '@/ui/lib/format'
import { tokenHex } from '@/ui/lib/tokens'
import { SERIES, seriesIndex } from './series'
import { Swatch } from './Swatch'

/** Resolved token colours (Recharts writes SVG attributes, which can't read var()). */
function useChartColors() {
  const { prefs } = usePrefs()
  const [colors, setColors] = useState<Record<string, string>>({})
  useEffect(() => {
    const read = () =>
      setColors({
        s0: tokenHex('--chart-1'), s1: tokenHex('--chart-2'), s2: tokenHex('--chart-3'), s3: tokenHex('--chart-4'),
        grid: tokenHex('--chart-grid'), zero: tokenHex('--chart-zero'), text: tokenHex('--text-secondary'),
        surface: tokenHex('--surface-solid'), surface2: tokenHex('--surface-solid-2'), border: tokenHex('--border-strong'),
      })
    const id = requestAnimationFrame(read)
    return () => cancelAnimationFrame(id)
  }, [prefs.theme])
  return colors
}

interface Row {
  hands: number
  [id: string]: number
}

/**
 * Bankroll over hands (lab.md 4.6): net units, one line per strategy, colour + dash + direct label,
 * zero line, and a "View as table" alternative with the final net and lowest point (LAB-04.5).
 */
export default function BankrollChart({ result }: { result: SimResult }) {
  const reduced = useReducedMotion()
  const colors = useChartColors()
  const [asTable, setAsTable] = useState(false)
  const ids = result.config.strategyIds
  const start = result.config.startingBankroll

  const data = useMemo(() => {
    const len = Math.max(...result.perStrategy.map((s) => s.bankrollSeries.length))
    const rows: Row[] = []
    for (let i = 0; i < len; i++) {
      const row: Row = { hands: Math.min(i * (result.perStrategy[0]?.seriesEvery ?? 1), result.config.hands) }
      for (const s of result.perStrategy) {
        const v = s.bankrollSeries[i]
        if (v !== undefined) row[s.strategyId] = v - start
      }
      rows.push(row)
    }
    return rows
  }, [result, start])

  const summary = result.perStrategy.map((s) => ({
    id: s.strategyId,
    name: s.strategyName,
    final: s.finalBankroll - start,
    low: s.minBankroll - start,
  }))
  const summaryText = summary.map((s) => `${s.name} ended at ${fmtSignedInt(s.final)} units (lowest ${fmtSignedInt(s.low)})`).join('; ')

  return (
    <section className="surface-solid flex flex-col gap-3 p-4 md:p-5" aria-labelledby="chart-heading" data-testid="bankroll-chart">
      <header className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h2 id="chart-heading" className="text-title-2">
            Bankroll over hands
          </h2>
          <p className="text-callout font-normal text-fg-muted">Net units, same cards for every strategy</p>
        </div>
        <Button variant="ghost" size="sm" aria-pressed={asTable} onClick={() => setAsTable((v) => !v)}>
          <Table2 aria-hidden className="size-4" />
          {asTable ? 'View as chart' : 'View as table'}
        </Button>
      </header>
      <p className="text-footnote text-fg-subtle">{summaryText}.</p>
      {asTable ? (
        <table className="tabular w-full text-left text-callout">
          <thead>
            <tr className="h-10 border-b border-border-subtle text-fg-muted">
              <th scope="col" className="font-medium">Strategy</th>
              <th scope="col" className="text-right font-medium">Final net (units)</th>
              <th scope="col" className="text-right font-medium">Lowest point (units)</th>
            </tr>
          </thead>
          <tbody>
            {summary.map((s) => (
              <tr key={s.id} className="h-11 border-b border-border-subtle last:border-b-0">
                <th scope="row" className="font-semibold">
                  <span className="inline-flex items-center gap-2">
                    <Swatch index={seriesIndex(ids, s.id)} />
                    {s.name}
                  </span>
                </th>
                <td className="text-right">{fmtSignedInt(s.final)}</td>
                <td className="text-right">{fmtSignedInt(s.low)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      ) : (
        <div className="h-[260px] md:h-[360px]" aria-hidden data-motion-state={reduced ? 'done' : 'running'}>
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={data} margin={{ top: 12, right: 112, bottom: 20, left: 8 }}>
              <CartesianGrid vertical={false} stroke={colors.grid} />
              <XAxis
                dataKey="hands"
                type="number"
                domain={[0, result.config.hands]}
                tickFormatter={(v: number) => fmtCompact(v)}
                tick={{ fill: colors.text, fontSize: 12 }}
                axisLine={false}
                tickLine={false}
                label={{ value: 'Hands played', position: 'insideBottom', offset: -12, fill: colors.text, fontSize: 12 }}
              />
              <YAxis
                tickFormatter={(v: number) => fmtCompact(v)}
                tick={{ fill: colors.text, fontSize: 12 }}
                axisLine={false}
                tickLine={false}
                width={56}
                label={{ value: 'Net units', angle: -90, position: 'insideLeft', fill: colors.text, fontSize: 12 }}
              />
              <ReferenceLine y={0} stroke={colors.zero} strokeWidth={1} label={{ value: 'Break-even', position: 'insideTopLeft', fill: colors.text, fontSize: 12 }} />
              <Tooltip
                contentStyle={{ background: colors.surface2, border: `1px solid ${colors.border}`, borderRadius: 12, fontSize: 14 }}
                labelStyle={{ color: colors.text }}
                labelFormatter={(v) => `${fmtInt(Number(v))} hands`}
                formatter={(v, name) => [fmtSignedInt(Number(v)), result.perStrategy.find((s) => s.strategyId === name)?.strategyName ?? String(name)]}
              />
              {result.perStrategy.map((s, i) => {
                const si = seriesIndex(ids, s.strategyId)
                const color = colors[`s${si}`]
                const last = data.length - 1
                return (
                  <Line
                    key={s.strategyId}
                    dataKey={s.strategyId}
                    name={s.strategyId}
                    stroke={color}
                    strokeWidth={2}
                    strokeDasharray={SERIES[si].dash}
                    dot={false}
                    activeDot={{ r: 4, strokeWidth: 2, stroke: colors.surface }}
                    isAnimationActive={!reduced}
                    animationDuration={400}
                    animationBegin={i * 60}
                    animationEasing="ease-out"
                    label={(p: { x?: number | string; y?: number | string; index?: number }) =>
                      p.index === last ? (
                        <text
                          key={`lbl-${s.strategyId}`}
                          x={Number(p.x) + 8}
                          y={Number(p.y) + 4 + (i - (result.perStrategy.length - 1) / 2) * 4}
                          fill={color}
                          fontSize={14}
                          fontWeight={600}
                          stroke={colors.surface}
                          strokeWidth={4}
                          paintOrder="stroke"
                        >
                          {s.strategyName.length > 14 ? `${s.strategyName.slice(0, 13)}…` : s.strategyName}
                        </text>
                      ) : (
                        <g key={`lbl-${s.strategyId}-${p.index}`} />
                      )
                    }
                  />
                )
              })}
            </LineChart>
          </ResponsiveContainer>
        </div>
      )}
    </section>
  )
}
