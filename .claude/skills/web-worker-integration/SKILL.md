---
name: web-worker-integration
description: Wires the Blackjack21 simulation Web Worker into the React UI - Vite module worker import, the typed start, cancel, progress, done and error message protocol, a useSimulation hook with throttled progress, cancellation and cleanup, and worker unit testing. Use when connecting the Strategy Lab to src/sim, changing the worker protocol, or debugging a frozen UI during simulations.
---

# Web Worker Integration (Nova, with Dex owning the worker internals)

Protocol types: `WorkerRequest` / `WorkerResponse` in `src/sim/protocol.ts` (skill `interface-contracts`).

## Creating the worker (Vite)
```ts
// Vite bundles this pattern; the URL must be a static string literal.
const worker = new Worker(new URL('../../sim/sim.worker.ts', import.meta.url), { type: 'module' });
```

## Worker side (Dex) - shape only
```ts
/// <reference lib="webworker" />
import type { WorkerRequest, WorkerResponse } from './protocol';
let cancelled = new Set<string>();
const post = (m: WorkerResponse) => self.postMessage(m);

self.onmessage = (e: MessageEvent<WorkerRequest>) => {
  const msg = e.data;
  if (msg.type === 'cancel') { cancelled.add(msg.runId); return; }
  try {
    const result = runSimulation(msg.config, {
      onProgress: (done, total) => post({ type: 'progress', runId: msg.runId, done, total }),
      isCancelled: () => cancelled.has(msg.runId),
      progressEvery: Math.max(1000, Math.floor(msg.config.hands / 100)),
    });
    if (!cancelled.has(msg.runId)) post({ type: 'done', runId: msg.runId, result });
  } catch (err) {
    post({ type: 'error', runId: msg.runId, message: String(err) });
  }
};
```
A synchronous loop can't see the `cancel` message until it yields: run in chunks (e.g. 5k hands, then `await new Promise(r => setTimeout(r, 0))`) or, simplest, cancel by calling `worker.terminate()` from the UI and creating a fresh worker next run.

## UI side: useSimulation
```ts
export function useSimulation() {
  const ref = useRef<Worker | null>(null);
  const [state, setState] = useState<SimState>({ status: 'idle' });
  const runId = useRef('');

  const start = useCallback((config: SimConfig) => {
    ref.current?.terminate();
    const w = new Worker(new URL('../../sim/sim.worker.ts', import.meta.url), { type: 'module' });
    ref.current = w; runId.current = crypto.randomUUID();
    w.onmessage = (e: MessageEvent<WorkerResponse>) => {
      const m = e.data; if (m.runId !== runId.current) return;     // ignore stale runs
      if (m.type === 'progress') setState({ status: 'running', done: m.done, total: m.total });
      if (m.type === 'done') setState({ status: 'done', result: m.result });
      if (m.type === 'error') setState({ status: 'error', message: m.message });
    };
    w.onerror = ev => setState({ status: 'error', message: ev.message });
    setState({ status: 'running', done: 0, total: config.hands });
    w.postMessage({ type: 'start', runId: runId.current, config } satisfies WorkerRequest);
  }, []);

  const cancel = useCallback(() => { ref.current?.terminate(); ref.current = null; setState({ status: 'cancelled' }); }, []);
  useEffect(() => () => ref.current?.terminate(), []);
  return { state, start, cancel } as const;
}
```

## Rules
- Only structured-clone-safe data crosses the boundary; strategies by id.
- Throttle progress to roughly 10 updates per second or fewer.
- Test `runSimulation` directly in Vitest (pure function); test the hook with a mocked Worker.

## Check
```
- [ ] UI stays at 60 fps during a 1M-hand run (DevTools performance panel)
- [ ] Cancel stops CPU usage immediately
- [ ] Starting a new run ignores messages from the old one
- [ ] `vite build` emits the worker chunk; works on the Netlify Deploy Preview
```
