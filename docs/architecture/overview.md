# Architecture Overview

Owner: Kai (solution-architect) · Status: first draft, 2026-12-01 · Readers: Dex, Nova, Harbor, Vera

Blackjack21 is a static single-page app on Netlify. All game logic and all simulations run in the user's browser. The only network dependency is the Deck of Cards API for Play, and Play keeps working without it.

> Educational simulator only. No real money.

## Goals and constraints

- **Netlify only** (ADR 0004): static `dist/` from `npm run build`, optional Functions/Blobs later. No other servers or databases.
- **One engine, three runtimes:** the engine is pure TypeScript with no React/DOM imports, so it runs on the main thread (Play), in a Web Worker (Lab) and in Vitest.
- **Two shoes, one interface** (ADR 0002): `ApiShoe` deals Play from the Deck of Cards API; the seeded `LocalShoe` deals the Lab, the tests, `?shoe=local&seed=<n>` and the Play fallback.
- **Simulations never run on the main thread** (ADR 0003).
- **Budgets** (performance-architecture): Play initial JS 200 KB gzip or less (scaffold: 83 KB); 100k hands on one strategy in 10 s or less; 60 fps during deals; Lighthouse mobile 85 or higher.

## Component diagram

```
 Browser: static bundle served by the Netlify CDN
 ┌─────────────────────────────────────────────────────────────────────┐
 │ UI (React, Nova)   src/ui, src/components                           │
 │   PlayScreen /         LabScreen /lab (lazy)      SettingsScreen    │
 │   useRound, useShoe    useSimulation              usePrefs          │
 └─────┬──────────────────────────┬────────────────────────────────────┘
       │ RoundEvent -> RoundState │ WorkerRequest / WorkerResponse
       │ (main thread)            │ (structured clone; strategies by id)
       │                          ▼
       │            ┌───────────────────────────────┐
       │            │ sim (Web Worker, Dex)         │
       │            │ sim.worker.ts -> runner, stats│
       │            └───────┬───────────────────────┘
       ▼                    ▼
 ┌──────────────────────────────────┐    ┌──────────────────────────────┐
 │ engine (pure, Dex)               │◄───│ strategies (pure, Dex)       │
 │ rules, hand value, round reducer,│    │ registry by id; charts from  │
 │ settlement, Hi-Lo counter        │    │ data/strategy/*.json (Vance) │
 └──────────────▲───────────────────┘    └──────────────────────────────┘
                │ Card[] (fed in by the caller, never fetched by the engine)
 ┌──────────────┴──────────────────────────────────┐
 │ ShoeProvider (src/types)                        │
 │  ApiShoe (Play) ──3 failures──► LocalShoe       │   LocalShoe (seeded) also
 │      │                         (seeded sfc32)   │   serves Lab, tests and
 └──────┼──────────────────────────────────────────┘   ?shoe=local&seed=<n>
        │ HTTPS, no key, CORS *
        ▼
   deckofcardsapi.com   (optional later: Netlify Function proxy, Harbor)
```

## Data flows

### 1. Play round (main thread)

```
UI: Deal (bet)  ──► step(state, {type:'bet'})           phase: dealing, cardsNeeded: 4
useRound        ──► shoe.draw(4)  (ApiShoe, 1 HTTP call: P, D-up, P, D-hole)
useRound        ──► step(state, {type:'cards', cards})  engine peeks, settles naturals,
                                                        else phase: playerTurn, legalActions
UI: Hit         ──► step(state, {type:'action','hit'})  cardsNeeded: 1 ──► draw(1) ──► 'cards'
...             ──► dealerTurn: loop while cardsNeeded > 0 { draw; step('cards') }
engine          ──► phase: settled, result: RoundResult (net, cardsSeen)
useRound        ──► bankroll += result.net; counter.see(cardsSeen)
UI: Next        ──► if shoe.needsReshuffle(): await shoe.reshuffle() (between rounds only)
                    step(state, {type:'next'}) ──► phase: betting
```

- The engine resolves instantly; the UI plays an animation queue derived from state changes and never blocks input on animations (Juni's rule). Animated elements expose `data-motion-state`.
- If `ApiShoe` fails (timeouts, `success:false`, 404, non-JSON), it retries, then after 3 failures switches to `LocalShoe` for the session and emits a `ShoeNotice` the UI shows calmly (ADR 0006). The round in progress finishes with cards from the new shoe; dealt cards never change.
- `?shoe=local&seed=<n>` skips the API entirely: the Play screen deals from `LocalShoe` with that seed (testability contract).

### 2. Lab run (worker)

```
LabScreen form ──► SimConfig {rules, strategyIds, hands, seed, limits, ...}
useSimulation  ──► createSimWorker(); postMessage({type:'start', runId, config})
sim.worker.ts  ──► runSimulation(config, hooks)   (pure, also called directly by Vitest)
                    one LocalShoe per strategy, all seeded with `seed`, run in lockstep
                    (common random numbers -> paired comparisons)
               ──► {type:'progress', done, total, elapsedMs, partial[]}   <= ~10/s
               ──► {type:'done', result: SimResult, elapsedMs}  | {type:'error', message}
useSimulation  ──► ignores messages whose runId is stale; Cancel = worker.terminate()
LabScreen      ──► verdict, EV ± 95% CI, house edge, SD, bankroll chart (Recharts, lazy)
```

## Folder structure and dependency rules

```
src/
  types/          canonical contracts (Kai). Types + constants only, imports nothing.
  engine/         rules, hand value, round reducer, settlement, count      (Dex, pure)
  shoe/           ApiShoe, LocalShoe, rng                                  (Dex)
  strategies/     registry + one file per strategy, reads data/strategy/   (Dex, pure)
  sim/            sim.worker.ts, client.ts, runner.ts, stats.ts            (Dex; client.ts shared with Nova)
  ui/screens/     PlayScreen, LabScreen, SettingsScreen                    (Nova)
  ui/hooks/       useRound, useShoe, useSimulation, usePrefs               (Nova)
  components/     ui/ (shadcn-style), 21st/, reactbits/, app components    (Nova)
  lib/utils.ts    cn()
data/strategy/    Vance's charts and strategy definitions (JSON)
netlify/functions optional API proxy (Harbor; nothing required for the draft)
tests/unit        Vitest   tests/stats  slow statistical checks   tests/e2e  Playwright
```

Allowed imports (enforced in review; no cycles):

| From | May import |
|---|---|
| `types` | nothing |
| `engine` | `types` |
| `shoe` | `types` (ApiShoe may import LocalShoe for fallback) |
| `strategies` | `types`, `engine`, `@data/strategy/*.json` |
| `sim` | `types`, `engine`, `shoe`, `strategies` |
| `ui`, `components` | everything above; never the reverse |

Pure paths (`engine`, `strategies`, `sim/runner.ts`, `sim/stats.ts`, `shoe/LocalShoe.ts`, `shoe/rng.ts`) use no `window`, `document`, `fetch`, `localStorage`, `setTimeout`, `Math.random` or `Date.now` (lint override in `.oxlintrc.json`). `tsconfig.worker.json` type-checks them against the WebWorker lib, without the DOM.

## Interfaces

All boundary types live in `src/types/index.ts`; they are explained in [interfaces.md](interfaces.md).

## Deployment

Static build to `dist/`, deployed manually by Dr. Lee from GitHub `main`. Build settings and SPA redirect belong in `netlify.toml` (Harbor). See [docs/ops/netlify-runbook.md](../ops/netlify-runbook.md).

## Decisions

| ADR | Title |
|---|---|
| [0001](adr/0001-frontend-stack.md) | Frontend stack |
| [0002](adr/0002-shoeprovider-split.md) | ShoeProvider split |
| [0003](adr/0003-simulations-in-web-worker.md) | Simulations in a Web Worker |
| [0004](adr/0004-netlify-only-hosting.md) | Netlify-only hosting |
| [0005](adr/0005-component-sourcing.md) | Component sourcing |
| [0006](adr/0006-api-resilience.md) | API resilience and LocalShoe fallback |

## Open questions

1. **Surrender preset (D2).** Default rules and Vance's three presets have no surrender, so the Surrender button will never be enabled in the draft. If Dr. Lee picks D2(b), Vance adds a preset and I add its id to `RulesPresetId` (additive change).
2. **`netlify.toml`** (build command, Node 22, publish `dist`, SPA redirect `/* /index.html 200`) is needed before the first deploy. It is Harbor's file; the runbook already assumes it.
3. **Engine fast path.** The sim may use a sync, integer-rank hot loop for speed. It must produce identical results to the `step()` reducer on the same seed; Vera should have one test comparing the two.
