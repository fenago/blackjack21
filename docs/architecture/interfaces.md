# Interfaces

Owner: Kai (solution-architect) · Status: first draft, 2026-12-01 · Readers: Dex, Nova, Vera, Harbor

**The code is the contract:** [`src/types/index.ts`](../../src/types/index.ts). Every exported type has a JSDoc comment. This page explains how the pieces fit together and which decisions are behind them; it does not repeat every field. If the two ever disagree, the code wins and this page gets fixed.

Import everything from one place:

```ts
import type { Card, ShoeProvider, RoundState, Strategy, SimConfig } from '@/types'
import { DEFAULT_RULES, RULES_PRESETS, PLAY_LIMITS } from '@/types'
```

## Ground rules

- `src/types` holds types and a few constants only. No logic, and it imports nothing from `src/`.
- **Units, not money.** Every amount is a number of betting units (Play: 1 chip = 1 unit).
- **Structured-clone safe** across the worker boundary: plain objects, arrays, numbers, strings, booleans, null. No functions, classes or Maps. Strategies cross by **id**.
- **String unions, not booleans,** when there are more than two states (`RoundPhase`, `HandStatus`, `ShoeKind`).
- **Changes:** propose to Kai, who writes an ADR if behavior changes, updates `src/types` and this page together, runs `npm run typecheck`, and tells Ace who is affected. Adding an optional field or a new union member that nobody switches on exhaustively is "additive"; everything else is "breaking".

## Settled conflicts between skills

The skills drafted before this contract disagreed. These are the canonical choices:

| Topic | Canonical | Not |
|---|---|---|
| Action values | `'hit' \| 'stand' \| 'double' \| 'split' \| 'surrender'` | letters `H S D P R` (those stay inside chart lookup) |
| `doubleOn` | `'any' \| '9-11' \| '10-11'` (Vance's spec) | `'any2'` |
| Surrender | `'none' \| 'late'`; default `'none'` (CLAUDE.md, rules-spec) | `'early'`; default `'late'` |
| Worker message id | `runId` | `jobId` |
| True count field | `CountSnapshot.trueCount` | `count.true` |
| Contract location | one file, `src/types/index.ts` | per-module `types.ts` files (modules may re-export) |
| Insurance | not in the draft: no phase, event or field (rules-spec section 6) | an `insurance` phase |
| Preset ids | `6d-s17-das-32`, `6d-h17-das-32`, `6d-s17-das-65` (Vance) | `vegas-6d-s17` etc. |

## Cards and shoes

- **`Card`** is the Deck of Cards API card, field for field. A ten is `"0"` in `code` and `"10"` in `value`. Render `image` / `images.svg` as given; never build URLs (the Ace of Diamonds file is `aceDiamonds.png`). `CARD_BACK_URL` is the back.
- **`Rank`** (`'A' | '2'..'10'`) is the blackjack rank strategies and charts use; J, Q, K and 10 all map to `'10'`, which matches `data/strategy/*.json`.
- **`ShoeProvider`**: `newShoe(decks)`, `draw(n)`, `remaining()`, `size()`, `needsReshuffle()`, `reshuffle()`, plus `kind`. `draw` rejects rather than returning fewer cards. `needsReshuffle()` is checked **between rounds only**. I added `size()` beyond CLAUDE.md's list so the UI and the true count need no separate deck maths.
- **`LocalShoeOptions`** `{decks, penetration, seed}`: same options give the same card order. Dex adds `LocalShoe.fromCodes([...])` for rigged test shoes.
- **`ApiShoeOptions`**: timeouts, retries, failures before fallback, `baseUrl` (so Harbor can swap in a proxy without touching callers) and an `onNotice(ShoeNotice)` callback for the UI's calm notices. See ADR 0006.

## Rules

- **`RulesConfig`** mirrors Vance's [rules-spec section 1](../strategy/rules-spec.md). `DEFAULT_RULES` is the CLAUDE.md default.
- **`RULES_PRESETS`** are Vance's three draft presets; `DEFAULT_PRESET_ID = '6d-s17-das-32'`.
- **Limits:** `DEFAULT_LIMITS` (Lab, 1 to 500 units), `PLAY_LIMITS` (5 to 500 chips), `CHIP_VALUES` (5, 10, 25, 100) and `PLAY_STARTING_BANKROLL` (1000) come from decision D3.

## Round engine (Dex builds, Nova consumes)

The engine is a pure reducer. It never draws cards itself; it **asks** for them.

```ts
// src/engine (Dex) exports, at minimum:
createRound(rules: RulesConfig): RoundState            // phase 'betting'
step(state: RoundState, event: RoundEvent): RoundState  // pure, immutable, never throws on illegal input
decisionContext(state, count, bankroll): RoundContext   // for the coach and strategies
handValue(cards: Card[]): HandValue
```

Caller loop (the `useRound` hook in Play, the runner in the Lab):

```ts
state = step(state, { type: 'bet', amount })
while (state.cardsNeeded > 0) {
  const cards = await shoe.draw(state.cardsNeeded)
  state = step(state, { type: 'cards', cards })
}
// then, in 'playerTurn': state = step(state, { type: 'action', action }) and run the loop again
```

- **`RoundState`** is everything the table renders: `phase`, `hands: HandState[]`, `activeHand`, `dealer: DealerState`, `legalActions`, `cardsNeeded`, `result`.
- **`legalActions`** drives the action bar. The UI never re-derives legality.
- **`DealerState.holeCardHidden`**: the hole card is in `cards[1]` but the UI renders `CARD_BACK_URL` (and does not announce it) while this is true. `visible` is the total of face-up cards only.
- **Deal order** of the 4-card batch is P, D-up, P, D-hole (rules-spec section 4), so seeded shoes reproduce exactly.
- **`RoundResult.cardsSeen`** includes the hole card and feeds the counter after the round.
- Illegal events return the state unchanged. Bets are validated by the caller against limits and bankroll before dispatch.

## Strategies

```ts
interface Strategy { id; name; description; countSystem; decide(ctx: RoundContext): Action; bet(ctx: BetContext): number; reset?(); report?() }
```

- `decide` must return an action in `ctx.hand`'s legal set (`canDouble`, `canSplit`, `canSurrender`). Chart collapse rules (`D -> H` and so on) come from `data/strategy/strategies.json` `common.chartLookup`.
- `bet` is called **before** any card of the round, with the count after the previous round. The caller clamps it to limits (and to the bankroll in Play).
- `bankroll` is `null` in the Lab: the bankroll is unlimited there (decision D5).
- `countSystem` tells the runner which count to keep (`'hilo'` for `hilo-1-8`, `'none'` otherwise).
- `report()` returns extra tallies such as `{ progressionBusts }` for Martingale; they appear as `SimStats.extras`.
- Built-in ids: `BUILTIN_STRATEGY_IDS` = `basic-flat`, `hilo-1-8`, `mimic-dealer`, `never-bust`, `basic-martingale` (the same as Vance's `strategies.json`). `SimConfig.strategyIds` stays `string[]`, so adding a strategy is not a contract change.
- Dex exports `getStrategy(id): Strategy` (a fresh instance per run) and `listStrategies(): StrategyInfo[]` from `src/strategies`.
- The Play coach calls `getStrategy('basic-flat').decide(decisionContext(...))`.

## Simulation and worker protocol

- **`SimConfig`**: `rules`, `strategyIds` (the first one is the baseline), `hands` per strategy, `seed`, `startingBankroll`, `baseUnit`, `limits`, `seriesPoints` (500 or fewer).
- **Pure runner:** `runSimulation(config: SimConfig, hooks?: SimHooks): SimResult` in `src/sim/runner.ts`. It has no worker globals, so Vitest calls it directly. Strategies run **in lockstep**, each on its own `LocalShoe` seeded with the same `seed` (common random numbers).
- **`SimStats`** formulas (Vance's simulation-statistics): `evPerHand = net / hands`; `sd` uses Welford; `ci95 = evPerHand ± 1.96·sd/√hands`; `houseEdge = −net / totalInitialBet` as a fraction; `evPerUnitWagered = net / totalWagered`.
- **`SimResult`** = top-level `SimStats` that mirror `perStrategy[0]` (the baseline), plus `perStrategy[]`, `comparisons[]` (paired `meanDiff` ± CI against the baseline), `config` and `handsPerSecond`.
- **Worker messages:**

| Direction | Message |
|---|---|
| UI to worker | `{type:'start', runId, config}`, `{type:'cancel', runId}` |
| Worker to UI | `{type:'progress', runId, done, total, elapsedMs, partial: StrategyProgress[]}` (about 10 per second at most; `done` = rounds per strategy) |
| | `{type:'done', runId, result, elapsedMs}` |
| | `{type:'error', runId, message}` |

- The UI ignores any message whose `runId` is not the current run. Cancel = `worker.terminate()` plus a new worker next time (simplest, and it stops the CPU at once); the `cancel` message exists for a chunked runner later.
- Create the worker **only** through `createSimWorker()` in `src/sim/client.ts`; it returns a `SimWorker` typed with this protocol.

## Testability contracts (Vera relies on these)

| Contract | Where | Owner |
|---|---|---|
| `?shoe=local&seed=<n>` makes Play deal from a seeded `LocalShoe` (`PlayUrlParams`) | `useShoe` / Play screen | Nova (parsing), Dex (`LocalShoe`) |
| `done.elapsedMs` on the worker's `done` message | `WorkerResponse` | Dex |
| `data-motion-state="idle\|running\|done"` on every animated element (`MotionState`) | components | Nova |
| Same `SimConfig` (incl. seed) gives an identical `SimResult` apart from timing fields | runner | Dex |
| Rigged shoes: `LocalShoe.fromCodes(['AS','0H',...])`, top card first | `src/shoe` | Dex |
| Shared QA report template | `.claude/skills/e2e-testing/qa-report-template.md` | Vera |

## UI preferences

`Preferences` (`theme`, `coach`, `showCount`, `reducedEffects`, `rulesPresetId`) persist to `localStorage` inside try/catch, with an in-memory fallback. Dark theme is the default. The Play bankroll is session-only and is **not** a preference (D3). Coach default is `'off'`; mistakes are flagged after the move without blocking it (D7).
