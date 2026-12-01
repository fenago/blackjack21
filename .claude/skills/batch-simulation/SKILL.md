---
name: batch-simulation
description: Implements the Blackjack21 batch simulator - a Web Worker that plays millions of seeded rounds with LocalShoe, streams progress, collects online statistics (Welford), supports paired strategy comparisons and cancellation, and returns a SimResult. Use when writing src/sim/, defining the worker message protocol, optimizing simulation speed, or adding a metric to Strategy Lab results.
---

# Batch simulation (owner: Dex)

Files: `src/sim/worker.ts` (entry), `src/sim/runner.ts` (pure, testable in Node/Vitest), `src/sim/stats.ts`.

## Message protocol

```ts
// UI → worker
type SimRequest = { type: 'start'; jobId: string; rules: RulesConfig; strategies: string[]; hands: number;
                    seed: number; bankroll?: number; progressEvery?: number }   // default progressEvery = 50_000
                | { type: 'cancel'; jobId: string };
// worker → UI
type SimMessage =
  | { type: 'progress'; jobId: string; done: number; total: number; partial: Record<string, StatsSnapshot> }
  | { type: 'done';     jobId: string; result: SimResult }
  | { type: 'error';    jobId: string; message: string };
```

Create with `new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' })` (Vite). Throttle progress to ≥ 100 ms apart so the UI thread isn't flooded.

## Runner loop (per strategy, same seed per strategy for paired comparison)

```
shoe = LocalShoe(seed, rules.decks, rules.penetration); counter.reset()
for i in 0..hands:
  if shoe.needsReshuffle(): shoe.reshuffle(); counter.reset(); strategy.reset?.()
  bet = strategy.bet({count: counter.snapshot(shoe.remaining()), ...})
  result = playRound(shoe, rules, strategy, counter, bet)   // pure engine, sync draws
  stats.add(result.net, bet); bankroll += result.net
  for c in result.cardsSeen: counter.see(c.code)
  if i % progressEvery == 0: post progress (check cancel flag)
```

Paired comparison: run each strategy with the same `seed`, store per-round nets in a `Float64Array` only when `hands ≤ 2M` (memory); otherwise compute the paired difference on the fly by running strategies in lockstep with separate shoe instances seeded identically.

## Stats (Welford, numerically stable)

```ts
add(x: number, wager: number) { this.n++; const d = x - this.mean; this.mean += d / this.n; this.m2 += d * (x - this.mean);
  this.wagered += wager; this.total += x; }
sd() { return Math.sqrt(this.m2 / (this.n - 1)); }   // se = sd/√n, ci95 = 1.96·se
```

`SimResult` per strategy: `n, evPerHand, sd, se, ci95, evPerUnitWagered, avgBet, maxBet, bankrollCurve (downsampled to ≤ 500 points), riskOfRuin?, seed, rulesId, durationMs`. Formulas: `simulation-statistics`.

## Performance targets

- ≥ 1M hands in ≤ 10 s on a mid laptop. Hot path: integer ranks (`Uint8Array`), no object allocation per card, no `Card` objects, no closures in the loop.
- Measure with `performance.now()`; report `handsPerSecond` in the result.

## Checks

```
- [ ] Same seed + same strategy → identical result (deterministic)
- [ ] 10M-hand basic strategy run on default rules within known-benchmarks tolerance
- [ ] Cancel stops within one progress interval
- [ ] runner.ts has no DOM or Worker globals (runs under Vitest)
```

**Handoff:** Nova renders progress/results (simulation-dashboard); Vera runs statistical-verification and performance-testing.
