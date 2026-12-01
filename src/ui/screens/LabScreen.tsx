import { useEffect, useState } from 'react'
import { createSimWorker } from '@/sim/client'

/**
 * Placeholder (Kai scaffold). Nova replaces this screen.
 * It references the worker so `vite build` proves the module-worker pipeline end to end.
 */
export default function LabScreen() {
  const [status, setStatus] = useState('idle')
  useEffect(() => {
    const worker = createSimWorker()
    worker.onmessage = (e) => setStatus(e.data.type)
    return () => worker.terminate()
  }, [])
  return (
    <main className="min-h-dvh p-6">
      <h1 className="text-2xl font-semibold">Strategy Lab</h1>
      <p className="text-muted-foreground">Worker: {status}</p>
    </main>
  )
}
