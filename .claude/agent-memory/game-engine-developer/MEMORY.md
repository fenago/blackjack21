# Dex memory (game-engine-developer)

## Project facts
- Contract = src/types/index.ts (Kai). Actions are words ('hit'...), CountSnapshot.trueCount, runId, no insurance in draft.
- tsconfig has `erasableSyntaxOnly`: NO constructor parameter properties (`constructor(readonly x)`); assign fields explicitly.
- Lint override bans Math.random/Date.now/fetch/setTimeout in engine, strategies, sim/runner+stats, shoe/LocalShoe+rng. ApiShoe is not in the list (allowed fetch/setTimeout/Math.random).
- Engine may import only @/types (dependency rule); card factory lives in src/shoe/cards.ts.
- Vitest default env is jsdom; put `// @vitest-environment node` on engine/sim tests. tests/stats/*.test.ts run in `npm test`; long runs gated by `BJ21_LONG=1` (describe.runIf).
- Console output from tests is swallowed; use process.stdout.write for long-run reports.

## Decisions (first draft, 2026-12-01)
- One code path: sim runner drives the same pure `step()` reducer; ~565k rounds/s in Node (1M x 4 strategies = 7 s). No fast path needed.
- LocalShoe shoe N seeded with mixSeed(seed, N) -> lockstep lanes share shoes even when consumption differs.
- ApiShoe follows contract defaults (5 s timeout, 2 retries 300/900 ms, fallback after failed call or 3 failed attempts) even though Ace's brief said 3 s / retry once.
- decisionContext returns null when no decision is pending (flagged to Kai/Nova).
- Bankroll affordability: `affordableActions(state, bankrollAtRoundStart)`; engine legalActions stay rules-only.

## Results to remember (10M rounds, seed 21)
- basic S17 0.433% (bench 0.40), H17 0.562% (0.62), 6:5 1.840% (1.79), never-bust 3.94% (3.91), mimic 5.69% (5.48, upper part of tolerance; SD 0.978 below Vance's 1.00-1.10 estimate), hilo-1-8 +0.385%/round, avg bet 1.456, SD 2.284.

## Pitfalls
- Check chart cells before writing expectations: 16 v 10 is 'Rh' (collapses to hit), not 'H'.
- Rigged-shoe tests: count dealer draws carefully (dealer 16 must draw; give it a card).
