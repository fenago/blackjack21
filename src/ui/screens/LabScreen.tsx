import { motion } from 'motion/react'
import { Play, TriangleAlert } from 'lucide-react'
import { lazy, Suspense, useEffect, useMemo, useRef } from 'react'
import { Link } from 'react-router-dom'
import { listStrategies } from '@/strategies'
import { RULES_PRESETS, type StrategyInfo } from '@/types'
import { ComparisonTable } from '@/components/lab/ComparisonTable'
import { LabSetup } from '@/components/lab/LabSetup'
import { ProgressBlock } from '@/components/lab/ProgressBlock'
import { StrategyCards } from '@/components/lab/StrategyCards'
import { Swatch } from '@/components/lab/Swatch'
import { seriesIndex } from '@/components/lab/series'
import { Rich, VerdictPanel } from '@/components/lab/Verdict'
import { Footer } from '@/components/layout/Footer'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { DEFAULT_LAB_FORM, toSimConfig, useLabConfig } from '@/ui/hooks/useLabConfig'
import { useReducedMotion } from '@/ui/hooks/useReducedMotion'
import { useSimulation } from '@/ui/hooks/useSimulation'
import { fmtInt, fmtPct, fmtSeconds } from '@/ui/lib/format'
import { buildVerdict } from '@/ui/lib/verdict'
import { variants } from '@/ui/motion'

const BankrollChart = lazy(() => import('@/components/lab/BankrollChart'))

function safeStrategies(): StrategyInfo[] {
  try {
    return listStrategies()
  } catch {
    return []
  }
}

function Panel({ children, className, tone }: { children: React.ReactNode; className?: string; tone?: 'warning' }) {
  return (
    <div className={cn('glass-2 glass-flat flex flex-col gap-3 p-6', className)} role={tone === 'warning' ? 'alert' : undefined}>
      {children}
    </div>
  )
}

/**
 * Strategy Lab (`/lab`): setup -> running -> results (verdict -> cards -> chart -> table).
 * The run itself lives in the app-level SimulationProvider so it survives navigation.
 */
export default function LabScreen() {
  const strategies = useMemo(safeStrategies, [])
  const names = useMemo(() => Object.fromEntries(strategies.map((s) => [s.id, s.name])), [strategies])
  const { form, update, config, hadSaved } = useLabConfig()
  const sim = useSimulation()
  const { state, run, cancel, markSeen } = sim
  const reduced = useReducedMotion()
  const headingRef = useRef<HTMLHeadingElement>(null)
  const running = state.status === 'running'

  useEffect(() => markSeen(), [markSeen, state.resultSeq])

  // Focus the results heading when a run completes (MI-09).
  const seenSeq = useRef(state.resultSeq)
  useEffect(() => {
    if (state.resultSeq !== seenSeq.current) {
      seenSeq.current = state.resultSeq
      headingRef.current?.focus()
    }
  }, [state.resultSeq])

  const result = state.result
  const verdict = useMemo(
    () => (result ? buildVerdict(result.perStrategy, result.config.hands, result.config.baseUnit) : null),
    [result],
  )

  const startRun = () => config && run(config)
  const runPreset = () => {
    update(DEFAULT_LAB_FORM)
    const c = toSimConfig(DEFAULT_LAB_FORM)
    if (c) run(c)
  }

  const cancelledPartial =
    state.status === 'cancelled' && state.progress && state.progress.total > 0 && state.progress.done / state.progress.total >= 0.01
      ? state.progress
      : null
  const cancelledEarly = state.status === 'cancelled' && !cancelledPartial
  const showEmpty = !hadSaved && !result && state.status === 'idle'
  const runConfig = state.config
  const runIds = runConfig?.strategyIds ?? form.strategyIds
  const presetLabel = (id?: string) => RULES_PRESETS.find((p) => p.rules === runConfig?.rules || p.id === id)?.label ?? ''

  if (state.status === 'unsupported') {
    return (
      <div className="bg-lab flex flex-1 flex-col p-4 md:p-8">
        <Panel tone="warning" className="mx-auto max-w-[560px]">
          <TriangleAlert aria-hidden className="size-5 text-warning" />
          <p>This browser can't run simulations. Try a current version of Chrome, Edge, Firefox or Safari.</p>
          <Button asChild variant="primary" size="md" className="self-start">
            <Link to="/">Go to Play</Link>
          </Button>
        </Panel>
        <Footer className="mt-auto" />
      </div>
    )
  }

  return (
    <div className="bg-lab flex flex-1 flex-col">
      <div className="mx-auto grid w-full max-w-[1264px] gap-6 p-4 md:p-8 lg:grid-cols-[var(--lab-config-w)_minmax(0,1fr)] lg:grid-rows-[auto_1fr] lg:gap-8">
        <div className="flex flex-col gap-4 lg:col-start-2 lg:row-start-1">
          <header className="flex flex-col gap-1">
            <h1 className="text-title-2 md:text-title-1">Strategy Lab</h1>
            <p className="text-body text-fg-muted">Compare strategies on the same shuffled cards.</p>
          </header>

          {showEmpty && (
            <Panel className="shadow-[inset_3px_0_0_var(--accent)]">
              <p className="text-headline">Basic Strategy vs Hi-Lo count</p>
              <p className="text-callout font-normal text-fg-muted">6 decks, 100,000 hands. See whether counting really beats the house.</p>
              <Button variant="primary" size="md" className="self-start" onClick={runPreset} data-testid="run-preset">
                <Play aria-hidden className="size-4" />
                Run this comparison
              </Button>
            </Panel>
          )}

          {state.status === 'error' && (
            <Panel tone="warning">
              <TriangleAlert aria-hidden className="size-5 text-warning" />
              <p>The simulation stopped unexpectedly. Your settings are saved. Try again, or try fewer hands.</p>
              <div className="flex flex-wrap gap-2">
                <Button variant="primary" size="md" onClick={() => runConfig && run(runConfig)}>
                  Retry
                </Button>
                <Button
                  variant="glass"
                  size="md"
                  onClick={() => {
                    update({ hands: 100_000 })
                    if (runConfig) run({ ...runConfig, hands: 100_000 })
                  }}
                >
                  Try 100,000 hands
                </Button>
              </div>
              <details className="text-callout text-fg-muted">
                <summary className="cursor-pointer">Details for bug reports</summary>
                <pre className="mt-2 overflow-x-auto rounded-md bg-surface p-2 font-mono text-footnote whitespace-pre-wrap">{state.error}</pre>
              </details>
            </Panel>
          )}

          {cancelledEarly && (
            <Panel>
              <p>Cancelled before enough hands to show results.</p>
            </Panel>
          )}

        </div>

        <div className="flex min-w-0 flex-col gap-4 lg:col-start-2 lg:row-start-2">
          {cancelledPartial && (
            <Panel className="relative">
              <span className="absolute top-4 right-4 inline-flex h-6 items-center rounded-full border border-warning/40 px-2 text-footnote font-semibold text-warning">
                Partial
              </span>
              <h2 ref={headingRef} tabIndex={-1} className="text-title-2 outline-none">
                Partial results
              </h2>
              <p className="text-body text-fg-muted">
                Cancelled after {fmtInt(cancelledPartial.done)} of {fmtInt(cancelledPartial.total)} hands. These partial results are less certain.
              </p>
              <ul className="flex flex-col">
                {runIds.map((id) => {
                  const p = cancelledPartial.partial.find((x) => x.strategyId === id)
                  return (
                    <li key={id} className="flex h-10 items-center gap-2">
                      <Swatch index={seriesIndex(runIds, id)} />
                      <span className="flex-1 text-callout">{names[id] ?? id}</span>
                      <span className="tabular text-headline">{p ? `${fmtPct(p.evPerHand)}*` : '—'}</span>
                    </li>
                  )
                })}
              </ul>
              <p className="text-footnote text-fg-muted">* Average per hand over the hands completed before cancelling.</p>
            </Panel>
          )}

          {result && verdict && (
            <motion.div
              key={state.resultSeq}
              className={cn('flex flex-col gap-6 transition-opacity', running && 'opacity-50')}
              variants={reduced ? variants.fadeReduced : undefined}
              initial={reduced ? 'hidden' : false}
              animate="shown"
              data-testid="results"
              aria-busy={running}
            >
              {running && <span className="self-start rounded-full border border-border-strong px-2 text-footnote text-fg-muted">Previous run</span>}
              <motion.div variants={reduced ? undefined : variants.banner} initial={reduced ? false : 'hidden'} animate="shown">
                <VerdictPanel ref={state.status === 'done' ? headingRef : undefined} verdict={verdict} keyValue={verdict.ranked[0] ? verdict.ranked[0].evPerHand / result.config.baseUnit : null} />
              </motion.div>
              <StrategyCards ranked={verdict.ranked} strategyIds={result.config.strategyIds} bestId={verdict.bestId} baseUnit={result.config.baseUnit} />
              <Suspense fallback={<div className="surface-solid skeleton h-[300px]" aria-label="Loading chart" />}>
                <BankrollChart result={result} />
              </Suspense>
              <ComparisonTable ranked={verdict.ranked} strategyIds={result.config.strategyIds} bestId={verdict.bestId} baseUnit={result.config.baseUnit} />
              <p className="text-footnote text-fg-muted" data-testid="run-meta">
                Rules: {presetLabel()} · {fmtInt(result.config.hands)} hands · Seed {result.config.seed}
                {state.elapsedMs != null ? ` · ${fmtSeconds(state.elapsedMs)}` : ''}
              </p>
              <p className="text-footnote text-fg-muted">
                <Rich text="Simulated results. Winning in a simulation does not mean winning at a real table." />
              </p>
            </motion.div>
          )}
        </div>

        <div className="lg:sticky lg:top-[80px] lg:col-start-1 lg:row-span-2 lg:row-start-1 lg:self-start">
          <LabSetup form={form} update={update} strategies={strategies} locked={running} canRun={!!config && !running} onRun={startRun}>
            {running && state.progress ? <ProgressBlock progress={state.progress} strategyIds={runIds} names={names} onCancel={cancel} /> : undefined}
          </LabSetup>
        </div>
      </div>
      <Footer className="mt-auto" />
    </div>
  )
}
