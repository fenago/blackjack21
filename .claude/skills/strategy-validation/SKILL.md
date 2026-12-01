---
name: strategy-validation
description: Verifies cell by cell that Blackjack21's coded strategies (basic strategy charts, Hi-Lo deviations, insurance rules) match Vance's machine-readable tables in data/strategy/*.json for every player hand and dealer upcard, and checks the tables themselves for completeness. Use when a strategy table or src/strategies changes, before any simulation result is trusted, or when someone reports the coach gave wrong advice.
---

# Strategy validation

Owner: Vera (qa-verification). Source of truth: `data/strategy/*.json` and `docs/strategy/` (Vance). Code under test: `src/strategies/`. Report format: `.claude/skills/e2e-testing/qa-report-template.md`.

## Two checks, always both

**1. Table completeness (validates Vance's JSON).** Each rule-set table must define an action for every cell:
- Hard totals 5–21 (or the range the JSON schema declares) × dealer upcards 2,3,4,5,6,7,8,9,10,A
- Soft totals A,2 (13) through A,9 (20) × 10 upcards
- Pairs 2,2 … A,A (10-value pairs as one row) × 10 upcards
- Actions limited to the schema's codes (e.g. H, S, D/H "double else hit", D/S, P, P/H "split if DAS else hit", R/H "surrender else hit")
- Missing or unknown cells → report to Vance. Do NOT guess.

**2. Code conformance (validates Dex's code).** For every cell, build a real hand (e.g. hard 12 vs 4 → `["0S","2D"]` and also `["7C","5H"]`), ask the strategy plug-in for its action, and compare with the JSON. Test at least two card compositions per hard total. Composition bugs hide there.

## Test shape (tests/unit/strategy-conformance.test.ts)

```ts
import table from "../../data/strategy/basic-6d-s17-das.json";
import { basicStrategy } from "../../src/strategies/basic";
const UPCARDS = ["2","3","4","5","6","7","8","9","0","A"];
for (const [rowKey, row] of Object.entries(table.hard)) {
  for (const up of UPCARDS) {
    it(`hard ${rowKey} vs ${up}`, () => {
      for (const hand of handsForHardTotal(Number(rowKey))) {          // ≥2 compositions
        const ctx = context({ hand, upcard: `${up}S`, canDouble: true, canSplit: false, rules: table.rules });
        expect(basicStrategy.decide(ctx).action).toBe(resolve(row[up], ctx)); // resolve "D/H" etc. by ctx
      }
    });
  }
}
// repeat for soft and pairs; add a "can't double on 3 cards" case for every D/H and D/S cell
```

Field names depend on Kai's interfaces. Match the real types, keep the structure.

## Conditional actions are where bugs live
- D/H on a 3-card hand → H. D/S on a 3-card hand → S.
- P/H with DAS off → H.
- R/H when surrender isn't offered → H.
- Pairs when splitting is no longer allowed (max hands) → use the hard/soft total row.

## Deviations (Hi-Lo, Illustrious 18, Fab 4)
For each index play, test the true count at index − 1 (basic action), at index (deviation), and at index + 1 (deviation). Check the direction ("≥" vs "≤") against Vance's spec. Insurance: take at true count ≥ +3 (or as Vance's spec says).

## Loop

```
Strategy Validation Progress:
- [ ] Completeness: every table, 0 missing/unknown cells
- [ ] Conformance: all cells, ≥2 compositions, all conditional fallbacks
- [ ] Deviations: index boundaries
- [ ] Mismatch → owner (Dex if code, Vance if table) → re-run full validation
```

Report as: "N/N cells match" plus a mismatch table (cell, expected, actual, composition).

## Handoff
Mismatches → Dex or Vance. PASS → unblocks statistical-verification (simulating a wrong chart wastes time).
