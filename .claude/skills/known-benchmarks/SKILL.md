---
name: known-benchmarks
description: Lists published blackjack house-edge benchmarks for the Blackjack21 default rules and common variants (H17, no DAS, 6:5, surrender, deck count) with sources, plus the test tolerance the simulator must meet. Use when writing docs/strategy/benchmarks.md, validating simulator output, setting QA tolerances, or answering what house edge a given rule set should produce.
---

# Known benchmarks (owner: Vance)

## Anchor benchmark (project default)

**6 decks, S17, DAS, double any two, split to 4, no RSA, no surrender, 3:2, peek, basic strategy: house edge 0.40% (player EV −0.004026).**
Source: Wizard of Odds house-edge calculator value as quoted by trainblackjack.app ("Blackjack House Edge"), consistent with the Wizard of Odds rule-variation table.

## Rule effects (Wizard of Odds "Blackjack Rule Variations")

Effects on player return, relative to 8 decks, S17, double any two, DAS, split to 4:

| Rule | Effect on player |
|---|---|
| Dealer hits soft 17 | −0.22% |
| No double after split | −0.14% |
| Double on 9–11 only / 10–11 only | −0.09% / −0.18% |
| Blackjack pays 6:5 | −1.39% |
| Late surrender (vs 10) / (vs A) | +0.07% / +0.00% |
| Resplit aces | +0.08% |
| Draw to split aces | +0.19% |
| No resplitting | −0.10% |
| Six decks (vs eight) | +0.02% |
| Four / double / single deck | +0.06% / +0.19% / +0.48% |

## Derived benchmarks (additive approximation — tolerance widened)

| Rule set (6D, 3:2 unless noted) | House edge | Derivation |
|---|---|---|
| S17 DAS (default) | 0.40% | published |
| S17 no DAS | 0.54% | published (trainblackjack.app) |
| H17 DAS | ≈0.62% | 0.40 + 0.22 |
| H17 no DAS | ≈0.76% | 0.40 + 0.22 + 0.14 (trainblackjack.app) |
| S17 DAS 6:5 | ≈1.79% | 0.40 + 1.39 |
| S17 DAS late surrender | ≈0.33% | 0.40 − 0.07 |

Additive effects are approximate (±0.03 pp); treat derived rows as soft checks.

## Test tolerance

The simulator uses total-dependent basic strategy and a cut card (75% penetration), which shifts results by a few hundredths of a percent versus the calculator. Pass criterion for Vera:

- Run ≥ 10,000,000 hands, fixed seed. 95% half-width ≈ ±0.071 pp (SD 1.15).
- **Pass if |simulated house edge − benchmark| ≤ 0.10 pp** for published rows, **≤ 0.13 pp** for derived rows.
- If it fails: rerun with a second seed. Two failures = engine bug; check payouts (3:2, doubled stakes), dealer S17/H17, split-ace handling and blackjack-after-split first.

## benchmarks.md template

```markdown
| Rule set id | RulesConfig diff from default | Expected HE | Tolerance | Source |
```

**Handoff:** benchmarks.md → Vera (statistical-verification), Dex (batch-simulation smoke test).
