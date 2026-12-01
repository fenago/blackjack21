---
name: unit-testable-design
description: Sets the Blackjack21 engine coding conventions that keep game logic deterministic and unit-testable - pure functions, dependency injection of shoes, RNG and clocks, rigged shoes, Vitest layout and naming, and coverage targets. Use when structuring engine, shoe, strategy or simulation code, writing Vitest tests, reviewing a pull request for testability, or deciding where side effects belong.
---

# Unit-testable design (owner: Dex)

## Rules

1. **Engine is pure.** `src/engine/**`, `src/strategies/**`, `src/sim/runner.ts`: no `fetch`, DOM, `Date.now()`, `Math.random()`, `setTimeout`, or module-level mutable state. Lint with `no-restricted-globals` / `no-restricted-properties` for these paths.
2. **Inject everything that varies:** `ShoeProvider`, RNG (`() => number`), clock, event emitter. Constructors/functions take them as parameters with production defaults wired in `src/app/`.
3. **Data in, data out.** State machine: `step(state, event, rules) → newState` (immutable). Results are plain objects (structured-clone-safe for the worker).
4. **Card identity by code.** Tests build cards with `card('AS')` helper; never hand-write image URLs.
5. **Side effects at the edges:** ApiShoe, worker glue, React hooks. These get thin integration tests with mocks; logic stays in pure modules.

## Test layout

```
tests/
  engine/hand.test.ts          # table-driven (it.each)
  engine/round.test.ts         # rigged shoes per edge case
  engine/rules.test.ts
  strategies/chart.test.ts     # every chart cell vs JSON
  shoe/local-shoe.test.ts
  shoe/api-shoe.test.ts        # fetch mocked with vi.fn
  sim/runner.test.ts           # small n, fixed seed, snapshot of stats
  sim/benchmark.test.ts        # 10M hands — tagged @slow, excluded from default run
```

Naming: `it('pays 1:1 for A+10 after splitting aces')` — behaviour, not implementation.

## Rigged-shoe pattern

```ts
// p1 d1 p2 d2 | one card to each split ace | dealer 16 draws 0H and busts
const shoe = LocalShoe.fromCodes(['AS','6H','AD','0C', '0S','0D', '0H']);
const end = playRound(shoe, DEFAULT_RULES, scripted(['P']), counter, 1);
expect(end.hands.map(h => h.outcome)).toEqual(['win', 'win']);   // 21s after split, not blackjack
expect(end.net).toBe(2);
```

`scripted(actions)` is a test Strategy that returns queued actions — lets tests drive any path.

## Coverage and commands

- Targets: engine + strategies ≥ 95% lines, shoes ≥ 85%. Slow statistical tests run in CI nightly / on demand: `vitest run --project slow`.
- Default: `npx vitest run`; watch: `npx vitest`.

Review checklist: no forbidden globals in pure paths · every bug fix adds a failing test first · tests use rigged shoes or fixed seeds, never live API.

**Handoff:** Vera owns the overall test strategy; this skill is Dex's contract for making code she can test.
