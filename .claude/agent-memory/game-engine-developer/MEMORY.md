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

- Play table default = late surrender ON (Dr. Lee, 2026-12-01): PLAY_DEFAULT_RULES / PLAY_DEFAULT_PRESET_ID ('6d-s17-das-ls-32') in src/types. DEFAULT_RULES, DEFAULT_PRESET_ID, Lab and benchmarks stay surrender-off.
- settle(): a surrendered hand vs a dealer natural loses the full bet (only reachable with dealerPeeks:false).

## Results to remember (10M rounds, seed 21)
- basic S17 0.433% (bench 0.40), H17 0.562% (0.62), 6:5 1.840% (1.79), never-bust 3.94% (3.91), mimic 5.69% (5.48, upper part of tolerance; SD 0.978 below Vance's 1.00-1.10 estimate), hilo-1-8 +0.385%/round, avg bet 1.456, SD 2.284.

- basic-flat LS (PLAY_DEFAULT_RULES), 10M, seed 24: HE 0.330% +/- 0.071%, SD 1.1411, surrender rate 4.47%.

## Pitfalls
- Surrender breaks seed pairing inside a shoe (card consumption differs): never assert LS net > no-LS net at small n.
- `it.each([...] as const)` with fewer callback params than tuple length fails tsc; type the table explicitly.
- Other agents edit netlify/ concurrently; a tsc -b failure there may not be yours: check per-project tsc.
- Check chart cells before writing expectations: 16 v 10 is 'Rh' (collapses to hit), not 'H'.
- Rigged-shoe tests: count dealer draws carefully (dealer 16 must draw; give it a card).
