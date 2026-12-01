---
name: statistical-verification
description: Proves Blackjack21's simulator is mathematically correct by running seeded basic-strategy simulations and checking the measured expected value per hand against Vance's published house-edge benchmarks, using confidence intervals sized from the number of hands and a declared tolerance, plus reproducibility and paired-comparison checks. Use when validating the simulator or src/sim, after any engine or rules change, before showing Strategy Lab results to Dr. Lee, or when an EV number looks suspicious.
---

# Statistical verification

Owner: Vera (qa-verification). Benchmarks and tolerances: `docs/strategy/benchmarks.md` (Vance). Run strategy-validation first. Report format: `.claude/skills/e2e-testing/qa-report-template.md`.

## The math (per-hand units of initial bet)

- σ ≈ 1.15 for basic strategy (doubles and splits included). Use the simulator's measured SD if reported.
- Standard error: **SE = σ / √n**
- 95% confidence interval: **EV̂ ± 1.96 · SE**
- Hands needed for half-width E: **n = (1.96 · σ / E)²**

| Hands n | SE | 95% half-width |
|---|---|---|
| 100,000 | 0.36% | ±0.71% |
| 1,000,000 | 0.115% | ±0.23% |
| 10,000,000 | 0.036% | ±0.07% |

At 100k hands, ±0.7% swamps a ~0.4–0.6% house edge. **Never use < 1,000,000 hands for a verification verdict.** 100k is fine for UI smoke tests only.

## Pass/fail rule

Inputs: benchmark B for the *exact* RulesConfig (decks, S17/H17, DAS, surrender, resplits, 3:2), tolerance T from benchmarks.md (covers rule-detail and strategy differences between published sources and our engine).

**PASS if |EV̂ − B| ≤ T + 1.96 · SE.** Otherwise FAIL.

Example: B = −0.40%, T = 0.10%, n = 1,000,000 → allowed gap 0.10% + 0.23% = 0.33%. Measured −0.46% → gap 0.06% → PASS. Measured −1.10% → gap 0.70% → FAIL (likely a payout or dealer-rule bug).

A FAIL is evidence of a bug, not bad luck: at 95%, a correct simulator fails about 1 time in 20. If a FAIL is marginal (gap within 1.2× allowed), re-run with **new** seeds and 4× the hands once. Fail again → bug. Never re-run until it passes.

## Seeds and reproducibility
- Verification seeds: 1–10, each running n/10 hands. Record the seeds in the report.
- Reproducibility check: the same seed + same RulesConfig + same code → **bit-identical** results (compare EV to all digits or a hash of the result). Any difference means hidden nondeterminism (Math.random, worker ordering). Critical bug → Dex.
- Worker split check: 1 worker × n hands vs 4 workers × n/4 (with derived seeds) must agree within CI.

## Paired comparisons (strategy A vs B)
For Lab comparisons, deal the **same shoes** (same seeds) to both strategies and test the per-shoe difference. The SE of the difference is far smaller than comparing two independent runs. Report diff ± 1.96·SE_diff. Only call a winner if the interval excludes 0.

## Benchmark suite (minimum)

| Run | Rules | Check |
|---|---|---|
| S1 | default 6D S17 DAS NS 3:2 | EV vs B |
| S2 | same, H17 | EV lower than S1 by roughly Vance's stated H17 cost |
| S3 | same, 6:5 | EV lower by roughly 1.4% (Vance confirms exact figure) |
| S4 | Hi-Lo with bet ramp | player edge positive per Vance's expectation; bankroll SD reported |
| S5 | Martingale vs flat (paired) | EV per unit wagered not significantly different (betting systems don't change edge) |

Relative checks (S2, S3, S5) catch bugs even when the absolute benchmark is uncertain.

## Loop

```
Stats Progress:
- [ ] strategy-validation PASS
- [ ] Benchmarks + T read from docs/strategy/benchmarks.md (if missing → ask Vance, stop)
- [ ] S1–S5 at ≥1M hands, seeds recorded
- [ ] Reproducibility + worker split checks
- [ ] Verdict per run using the pass rule; report EV̂, SE, CI, B, T, gap
- [ ] FAIL → Dex (engine/sim) with seed + rules; spec doubt → Vance
```

## Handoff
Report → Ace. Every number shown to Dr. Lee in the Lab must come from a simulator that passed S1 on the current code.
