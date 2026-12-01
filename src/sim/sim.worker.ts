/// <reference lib="webworker" />
/**
 * Simulation worker entry: protocol glue only around the pure `runSimulation` (src/sim/runner.ts).
 * Protocol: WorkerRequest / WorkerResponse in src/types (ADR 0003).
 * Cancel = `worker.terminate()` from the UI (the run is synchronous, so a `cancel` message is only
 * seen between runs; it is accepted and ignored).
 */
import type { WorkerRequest, WorkerResponse } from '@/types'
import { runSimulation } from './runner'

const ctx = self as unknown as DedicatedWorkerGlobalScope
const post = (m: WorkerResponse) => ctx.postMessage(m)

ctx.onmessage = (e: MessageEvent<WorkerRequest>) => {
  const msg = e.data
  if (msg.type !== 'start') return
  const { runId, config } = msg
  const now = () => performance.now()
  const t0 = now()
  try {
    const result = runSimulation(config, {
      now,
      onProgress: (done, total, partial) =>
        post({ type: 'progress', runId, done, total, elapsedMs: now() - t0, partial }),
    })
    post({ type: 'done', runId, result, elapsedMs: now() - t0 })
  } catch (err) {
    post({ type: 'error', runId, message: err instanceof Error ? err.message : String(err) })
  }
}
