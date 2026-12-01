---
name: unit-testing
description: Writes and runs Vitest unit tests for Blackjack21's game engine, shoes, strategies and simulation code, covering hand totals, payouts, the rules options and blackjack edge cases such as soft hands, split aces, dealer peek and soft 17, using stacked or seeded shoes for deterministic deals. Use when testing src/engine, src/shoe, src/strategies or src/sim, reviewing engine changes, reproducing a reported wrong outcome, or adding a regression test.
---

# Unit testing (Vitest)

Owner: Vera (qa-verification). Dex writes unit tests alongside his code. Vera owns the edge-case catalogue below and adds regression tests for every bug found. Report format: `.claude/skills/e2e-testing/qa-report-template.md`.

## Conventions
- Location: `tests/unit/<module>.test.ts`. Run with `npx vitest run` (or `npm run test:unit`).
- Deterministic deals: use a **stacked shoe** helper (`stackedShoe(["AS","0H","9C",...])`, which deals in exactly that order) or `LocalShoe` with a fixed seed. Never use `Math.random` in tests.
- Card codes follow the Deck of Cards API: ten is `0` (`0H`), value strings are `"ACE"`, `"KING"`, `"10"`…
- Expected outcomes come from `docs/strategy/` (Vance), not from running the code. If the spec is silent, ask Vance and record the answer as a test.
- Test rules via `RulesConfig`, using both the default (6D, S17, DAS, no surrender, 3:2) and at least one variant (H17, 6:5).

## Edge-case catalogue (all must exist)

| Area | Case | Expect |
|---|---|---|
| Totals | A+6 | soft 17 |
| Totals | A+6+10 | hard 17 |
| Totals | A+A+9 | soft 21 (not 31, not blackjack) |
| Totals | A+A+A+A+7 | soft 21 |
| Blackjack | A+K initial two cards | natural; pays 3:2 (1.5) |
| Blackjack | A+K after split | 21, NOT a natural; pays 1:1 |
| Blackjack | player natural vs dealer natural | push |
| Dealer | S17: dealer A+6 | stands |
| Dealer | H17: dealer A+6 | hits |
| Dealer | peek, upcard A/10, dealer natural | hand ends before player acts; only insurance/even-money settles |
| Double | after split (DAS on/off) | allowed only when DAS on |
| Double | on 3+ cards | rejected |
| Split | aces | one card each, no further hits (unless rules say resplit/hit) |
| Split | 10-value cards K+Q | split allowed only if rules allow unlike tens (spec decides) |
| Split | max hands | respects rule limit |
| Payout | 6:5 rule | natural pays 1.2 |
| Bust | player busts then dealer busts | player still loses |
| Shoe | cut card reached mid-round | round completes, reshuffle before next round |
| Shoe | same seed twice | identical card sequence |
| Shoe | 6-deck shoe | 312 cards, each code exactly 6 times |
| ApiShoe | HTTP 200 + success:false | treated as error (see api-failure-testing) |

## Loop

```
Unit Progress:
- [ ] Every catalogue row has a test (grep test names)
- [ ] npx vitest run → all green
- [ ] Coverage on src/engine and src/strategies ≥ 90% lines (npx vitest run --coverage)
- [ ] Each bug found anywhere → failing regression test first, then fix by owner, then green
```

## Handoff
Failures → Dex (engine, shoe, strategies, sim) with the failing test name and seed. Spec ambiguities → Vance. Results go in the QA report row "Unit".
