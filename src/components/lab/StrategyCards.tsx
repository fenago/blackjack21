import { motion } from 'motion/react'
import { Trophy } from 'lucide-react'
import type { StrategyResult } from '@/types'
import { AnimatedNumber } from '@/components/AnimatedNumber'
import { cn } from '@/lib/utils'
import { useReducedMotion } from '@/ui/hooks/useReducedMotion'
import { fmtFixed, fmtPct } from '@/ui/lib/format'
import { variants } from '@/ui/motion'
import { Swatch } from './Swatch'
import { seriesIndex } from './series'
import { EXPLAIN, Term } from './Term'

export function BestBadge() {
  return (
    <span className="inline-flex h-6 items-center gap-1 rounded-full bg-accent-soft px-2 text-footnote font-semibold text-accent" data-testid="best-badge">
      <Trophy aria-hidden className="size-3.5" />
      Best
    </span>
  )
}

function Tile({ value, label, sub, explain }: { value: React.ReactNode; label: string; sub: string; explain: string }) {
  return (
    <div className="flex flex-col gap-1 px-0 py-3 sm:px-4 sm:py-0 sm:first:pl-0">
      <span className="text-title-1">{value}</span>
      <span className="text-callout text-fg-muted">
        <Term explain={explain}>{label}</Term>
      </span>
      <span className="text-footnote text-fg-muted">{sub}</span>
    </div>
  )
}

/** One card per strategy, best -> worst, with EV / house edge / SD tiles (lab.md 4.5). */
export function StrategyCards({ ranked, strategyIds, bestId, baseUnit }: { ranked: StrategyResult[]; strategyIds: string[]; bestId: string | null; baseUnit: number }) {
  const reduced = useReducedMotion()
  return (
    <div className="grid gap-4 xl:grid-cols-2" data-testid="strategy-cards">
      {ranked.map((r, i) => {
        const best = r.strategyId === bestId
        const ev = r.evPerHand / baseUnit
        return (
          <motion.article
            key={r.strategyId}
            custom={i}
            variants={reduced ? variants.fadeReduced : variants.listItem}
            initial="hidden"
            animate="shown"
            className={cn('glass-2 glass-flat flex flex-col gap-4 p-5', best && 'border-accent')}
            aria-label={r.strategyName}
          >
            <header className="flex items-center gap-2">
              <Swatch index={seriesIndex(strategyIds, r.strategyId)} />
              <h3 className="flex-1 text-headline">{r.strategyName}</h3>
              {best && <BestBadge />}
            </header>
            <div className="grid divide-y divide-border-subtle sm:grid-cols-3 sm:divide-x sm:divide-y-0">
              <Tile
                value={<AnimatedNumber value={ev * 100} decimals={2} signed suffix="%" trigger="view" />}
                label="Average per hand"
                sub={`95% range ${fmtPct(r.ci95[0] / baseUnit)} to ${fmtPct(r.ci95[1] / baseUnit)}`}
                explain={EXPLAIN.ev}
              />
              <Tile
                value={<AnimatedNumber value={r.houseEdge * 100} decimals={2} suffix="%" trigger="view" />}
                label="House edge"
                sub="Casino's long-run advantage"
                explain={EXPLAIN.houseEdge}
              />
              <Tile value={`${fmtFixed(r.sd, 2)} units`} label="Swing per hand" sub="Standard deviation" explain={EXPLAIN.sd} />
            </div>
          </motion.article>
        )
      })}
    </div>
  )
}
