import { useEffect, useState } from 'react'
import { createSimWorker } from '@/sim/client'
import { DEFAULT_LIMITS, DEFAULT_RULES, DEFAULT_SEED, type SimConfig } from '@/types'

/**
 * Placeholder (Kai scaffold). Nova replaces this screen.
 * It sends one `start` message so the build and a smoke test prove the module-worker pipeline.
 */
export default function LabScreen() {
  const [status, setStatus] = useState('idle')
  useEffect(() => {
    const worker = createSimWorker()
    worker.onmessage = (e) => setStatus(e.data.type)
    const config: SimConfig = {
      rules: DEFAULT_RULES,
      strategyIds: ['basic-flat'],
      hands: 10_000,
      seed: DEFAULT_SEED,
      startingBankroll: 1000,
      baseUnit: 1,
      limits: DEFAULT_LIMITS,
      seriesPoints: 500,
    }
    worker.postMessage({ type: 'start', runId: 'scaffold', config })
    return () => worker.terminate()
  }, [])
  return (
    <main className="min-h-dvh p-6">
      <h1 className="text-2xl font-semibold">Strategy Lab</h1>
      <p className="text-muted-foreground">Worker: {status}</p>
    </main>
  )
}
