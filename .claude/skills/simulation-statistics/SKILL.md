---
name: simulation-statistics
description: Defines the statistics the Blackjack21 Strategy Lab reports - expected value, standard deviation, standard error, 95% confidence intervals, hands needed for a target precision, and risk of ruin - with formulas, worked numbers and a results template. Use when designing simulation output, deciding how many hands to simulate, comparing two strategies, interpreting whether a difference is real, or setting statistical test tolerances.
---

# Simulation statistics (owner: Vance)

Unit = 1 initial bet. "Per hand" = per round (all split/double outcomes of a round summed).

## Formulas

| Quantity | Formula |
|---|---|
| EV per hand | `μ = Σ result_i / n` |
| Variance / SD per hand | `s² = Σ(result_i − μ)² / (n − 1)`, `s = √s²` — compute online (Welford) in the worker |
| Standard error of EV | `SE = s / √n` |
| 95% CI | `μ ± 1.96 · SE` |
| Hands for half-width h | `n = (1.96 · s / h)²` |
| House edge | `−μ` (report as %) |
| EV per unit wagered | `Σ result / Σ initial+extra stake` (needed for betting-system comparisons) |
| Risk of ruin (μ > 0, bankroll B units) | `RoR ≈ exp(−2 μ B / s²)`; for μ ≤ 0 with no stop-win, RoR → 100% |
| N0 (hands to overcome 1 SD) | `N0 = s² / μ²` |

Reference SD: ≈ 1.14–1.15 units per hand flat-betting multi-deck (Wizard of Odds variance appendix: variance 1.303, SD 1.142 for 6D S17 DAS LS RSA). With a bet spread, measure SD — it grows roughly with average bet².

## Worked precision table (s = 1.15)

| Hands | SE (pp of house edge) | 95% half-width |
|---|---|---|
| 100,000 | 0.36% | ±0.71% |
| 1,000,000 | 0.115% | ±0.23% |
| 10,000,000 | 0.036% | ±0.071% |
| 100,000,000 | 0.0115% | ±0.023% |

So 100k hands **cannot** distinguish 0.4% from 0.6%. Default Lab runs: 1M hands (quick), 10M (benchmark).

## Comparing two strategies

Use the **same seeds** (common random numbers): run strategy A and B on identical shoes and compute the per-round difference `d_i = a_i − b_i`; report `mean(d) ± 1.96 · sd(d)/√n`. This is far tighter than comparing two independent CIs. Note: shoes diverge after the first different decision, so the gain is partial — still use it.

## Lab results template

```markdown
### <Strategy name> — <rules id>, <n> hands, seed <seed>
EV/hand: −0.41% ± 0.07% (95% CI)  ·  house edge 0.41%
SD/hand: 1.15 units  ·  avg bet: 1.00 units  ·  EV per unit wagered: −0.41%
Bankroll: start 1000 → end 958 (units) · RoR (est.): n/a (negative EV)
Vs. baseline (basic strategy, same seeds): +0.00% ± 0.02%
Verdict: within benchmark tolerance ✔
```

Checklist: n and seed always shown · CI always shown next to EV · never call a difference "better" unless the CI of the difference excludes 0.

**Handoff:** formulas → Dex (batch-simulation), Nova (simulation-dashboard), Vera (statistical-verification).
