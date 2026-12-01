import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { createSimWorker, type SimWorker } from '@/sim/client'
import type { SimConfig, SimResult, StrategyProgress, WorkerResponse } from '@/types'
import { simUiThrottleMs } from '@/ui/motion'
import { buildVerdict } from '@/ui/lib/verdict'
import { useAnnouncer } from './useAnnouncer'

/**
 * App-level Strategy Lab runner (ADR 0003): the worker lives above the routes, so a run keeps
 * going when the user switches to Play (AC-LAB-10). Cancel = terminate (stops CPU at once);
 * a fresh worker is created for every run. Messages from stale runIds are ignored.
 */
export type SimStatus = 'idle' | 'running' | 'done' | 'cancelled' | 'error' | 'unsupported'

export interface SimProgress {
  done: number
  total: number
  elapsedMs: number
  partial: StrategyProgress[]
}

export interface SimState {
  status: SimStatus
  config: SimConfig | null
  progress: SimProgress | null
  result: SimResult | null
  elapsedMs: number | null
  error: string | null
  /** Bumped on every new completed result so the results view can re-run its reveal. */
  resultSeq: number
}

interface SimValue {
  state: SimState
  run: (config: SimConfig) => void
  cancel: () => void
  reset: () => void
  /** Rounded percent while running, else null (nav badge). */
  percent: number | null
  /** True after a run completed while the user was elsewhere and hasn't viewed it yet. */
  unseen: boolean
  markSeen: () => void
}

const INITIAL: SimState = { status: 'idle', config: null, progress: null, result: null, elapsedMs: null, error: null, resultSeq: 0 }
const SimContext = createContext<SimValue | null>(null)

const newRunId = () =>
  typeof crypto !== 'undefined' && 'randomUUID' in crypto ? crypto.randomUUID() : `run-${Date.now()}-${Math.random()}`

export function SimulationProvider({ children, createWorker = createSimWorker }: { children: ReactNode; createWorker?: () => SimWorker }) {
  const { announce } = useAnnouncer()
  const [state, setState] = useState<SimState>(() =>
    typeof Worker === 'undefined' ? { ...INITIAL, status: 'unsupported' } : INITIAL,
  )
  const [unseen, setUnseen] = useState(false)
  const workerRef = useRef<SimWorker | null>(null)
  const runIdRef = useRef('')
  const lastUiRef = useRef(0)
  const milestoneRef = useRef(0)

  const stop = () => {
    workerRef.current?.terminate()
    workerRef.current = null
  }

  const run = useCallback(
    (config: SimConfig) => {
      stop()
      let worker: SimWorker
      try {
        worker = createWorker()
      } catch (err) {
        setState((s) => ({ ...s, status: 'error', config, error: String(err) }))
        return
      }
      const runId = newRunId()
      runIdRef.current = runId
      workerRef.current = worker
      lastUiRef.current = 0
      milestoneRef.current = 0
      setUnseen(false)

      worker.onmessage = (e: MessageEvent<WorkerResponse>) => {
        const m = e.data
        if (m.runId !== runIdRef.current) return
        if (m.type === 'progress') {
          const pct = m.total > 0 ? (m.done / m.total) * 100 : 0
          const milestone = [75, 50, 25].find((x) => pct >= x && milestoneRef.current < x)
          if (milestone) {
            milestoneRef.current = milestone
            announce(`Simulation ${milestone}% complete.`)
          }
          const now = performance.now()
          if (now - lastUiRef.current < simUiThrottleMs) return
          lastUiRef.current = now
          setState((s) => ({ ...s, progress: { done: m.done, total: m.total, elapsedMs: m.elapsedMs, partial: m.partial } }))
        } else if (m.type === 'done') {
          stop()
          setState((s) => ({
            ...s,
            status: 'done',
            result: m.result,
            elapsedMs: m.elapsedMs,
            progress: s.progress ? { ...s.progress, done: m.result.config.hands, total: m.result.config.hands } : null,
            resultSeq: s.resultSeq + 1,
          }))
          setUnseen(true)
          announce(buildVerdict(m.result.perStrategy, m.result.config.hands, m.result.config.baseUnit).announcement)
        } else if (m.type === 'error') {
          stop()
          setState((s) => ({ ...s, status: 'error', error: m.message }))
        }
      }
      worker.onerror = (ev) => {
        stop()
        setState((s) => ({ ...s, status: 'error', error: ev.message || 'Worker error' }))
      }
      setState((s) => ({
        ...s,
        status: 'running',
        config,
        error: null,
        progress: { done: 0, total: config.hands, elapsedMs: 0, partial: [] },
      }))
      worker.postMessage({ type: 'start', runId, config })
    },
    [announce, createWorker],
  )

  const cancel = useCallback(() => {
    if (!workerRef.current) return
    workerRef.current.postMessage({ type: 'cancel', runId: runIdRef.current })
    stop()
    runIdRef.current = ''
    setState((s) => ({ ...s, status: 'cancelled' }))
    announce('Simulation cancelled.')
  }, [announce])

  const reset = useCallback(() => setState((s) => ({ ...s, status: 'idle', error: null })), [])
  const markSeen = useCallback(() => setUnseen(false), [])

  useEffect(() => () => stop(), [])

  const percent =
    state.status === 'running' && state.progress && state.progress.total > 0
      ? Math.floor((state.progress.done / state.progress.total) * 100)
      : null

  const value = useMemo(
    () => ({ state, run, cancel, reset, percent, unseen, markSeen }),
    [state, run, cancel, reset, percent, unseen, markSeen],
  )
  return <SimContext.Provider value={value}>{children}</SimContext.Provider>
}

export function useSimulation(): SimValue {
  const ctx = useContext(SimContext)
  if (!ctx) throw new Error('useSimulation must be used inside <SimulationProvider>')
  return ctx
}
