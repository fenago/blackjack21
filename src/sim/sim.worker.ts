/// <reference lib="webworker" />
/**
 * Simulation worker entry. STUB (Kai scaffold): Dex replaces the body with a call to the pure
 * `runSimulation(config, hooks)` in src/sim/runner.ts. Keep this file thin: protocol glue only.
 */
import type { WorkerRequest, WorkerResponse } from '@/types'

// Strategy tables: import JSON from data/strategy via the @data alias, e.g.
//   import s17 from '@data/strategy/multi-deck-s17-das.json'
// The glob below proves the alias + JSON pipeline works even before Vance's files exist.
const strategyTables = import.meta.glob('@data/strategy/*.json', { eager: true, import: 'default' })

const ctx = self as unknown as DedicatedWorkerGlobalScope
const post = (m: WorkerResponse) => ctx.postMessage(m)

ctx.onmessage = (e: MessageEvent<WorkerRequest>) => {
  const msg = e.data
  if (msg.type === 'cancel') return
  post({
    type: 'error',
    runId: msg.runId,
    message: `Simulation not implemented yet (${Object.keys(strategyTables).length} strategy tables found).`,
  })
}
