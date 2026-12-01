import './dom-stubs'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import type { SimWorker } from '@/sim/client'
import { runSimulation } from '@/sim/runner'
import type { WorkerRequest, WorkerResponse } from '@/types'
import { AnnouncerProvider } from '@/ui/hooks/useAnnouncer'
import { PrefsProvider } from '@/ui/hooks/usePrefs'
import { SimulationProvider, useSimulation } from '@/ui/hooks/useSimulation'
import { DEFAULT_LIMITS, DEFAULT_RULES } from '@/types'

/** In-process fake worker running Dex's pure runner. */
function fakeWorker(mode: 'ok' | 'error' = 'ok'): SimWorker {
  const w = {
    onmessage: null as ((ev: MessageEvent<WorkerResponse>) => void) | null,
    onerror: null,
    terminated: false,
    postMessage(msg: WorkerRequest) {
      if (msg.type !== 'start') return
      setTimeout(() => {
        const emit = (m: WorkerResponse) => !w.terminated && w.onmessage?.({ data: m } as MessageEvent<WorkerResponse>)
        if (mode === 'error') return emit({ type: 'error', runId: msg.runId, message: 'boom' })
        const result = runSimulation(msg.config, {
          onProgress: (done, total, partial) => emit({ type: 'progress', runId: msg.runId, done, total, elapsedMs: 1, partial }),
        })
        emit({ type: 'done', runId: msg.runId, result, elapsedMs: 5 })
      }, 0)
    },
    terminate() {
      w.terminated = true
    },
  }
  return w as unknown as SimWorker
}

function Probe() {
  const { state, run } = useSimulation()
  return (
    <div>
      <span data-testid="status">{state.status}</span>
      <button
        onClick={() =>
          run({ rules: DEFAULT_RULES, strategyIds: ['basic-flat', 'never-bust'], hands: 2000, seed: 1, startingBankroll: 1000, baseUnit: 1, limits: DEFAULT_LIMITS, seriesPoints: 50 })
        }
      >
        go
      </button>
    </div>
  )
}

describe('SimulationProvider', () => {
  it('runs to done and announces the verdict', async () => {
    const user = userEvent.setup()
    render(
      <PrefsProvider>
        <AnnouncerProvider>
          <SimulationProvider createWorker={() => fakeWorker()}>
            <Probe />
          </SimulationProvider>
        </AnnouncerProvider>
      </PrefsProvider>,
    )
    await user.click(screen.getByText('go'))
    await waitFor(() => expect(screen.getByTestId('status')).toHaveTextContent('done'), { timeout: 10_000 })
    expect(screen.getByTestId('live-region').textContent).toMatch(/hands/)
  })

  it('surfaces worker errors', async () => {
    const user = userEvent.setup()
    render(
      <PrefsProvider>
        <AnnouncerProvider>
          <SimulationProvider createWorker={() => fakeWorker('error')}>
            <Probe />
          </SimulationProvider>
        </AnnouncerProvider>
      </PrefsProvider>,
    )
    await user.click(screen.getByText('go'))
    await waitFor(() => expect(screen.getByTestId('status')).toHaveTextContent('error'))
  })
})
