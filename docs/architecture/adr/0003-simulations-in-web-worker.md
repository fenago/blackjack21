# 0003. Simulations run in a Web Worker; strategies cross by id

- Status: accepted
- Date: 2026-12-01
- Deciders: Kai, Dex, Nova

## Context
Lab runs of 10k to 1M hands per strategy, with up to 4 strategies, would freeze the UI on the main thread. Netlify Functions have execution time limits and would cost server time for work the user's CPU does for free.

## Decision
All batch simulation runs in a module Web Worker (`src/sim/sim.worker.ts`), created only through `createSimWorker()` in `src/sim/client.ts`. The worker is thin glue around the pure `runSimulation(config, hooks)` in `src/sim/runner.ts`. Messages follow `WorkerRequest` / `WorkerResponse` in `src/types`: structured-clone-safe data only, strategies referenced by id, every message tagged with `runId`, progress at most about 10 times per second with per-strategy partials, and `elapsedMs` on `done`.

## Consequences
- Good: the UI stays at 60 fps during a run; the runner is unit-testable in Vitest without a worker; strategy JSON is bundled into the worker through the `@data` alias.
- Good: cancel is instant via `worker.terminate()`.
- Bad / trade-offs: the strategy code and the JSON charts ship twice (main bundle for the coach, worker bundle for the Lab), a few KB. Results live only in memory: nothing is saved (out of draft scope).
- Follow-ups: Dex owns the runner and worker internals; Nova owns `useSimulation`; Vera measures 100k hands in 10 s or less using `elapsedMs`.
