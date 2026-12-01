import type { WorkerRequest, WorkerResponse } from '@/types'

/** A Worker typed with the simulation protocol from src/types. */
export interface SimWorker extends Worker {
  postMessage(message: WorkerRequest): void
  onmessage: ((this: Worker, ev: MessageEvent<WorkerResponse>) => void) | null
}

/**
 * Create the simulation worker. The `new URL(..., import.meta.url)` must stay a static
 * literal in this file so Vite can bundle the worker. UI code calls this; never `new Worker` elsewhere.
 */
export function createSimWorker(): SimWorker {
  return new Worker(new URL('./sim.worker.ts', import.meta.url), {
    type: 'module',
    name: 'blackjack21-sim',
  }) as SimWorker
}
