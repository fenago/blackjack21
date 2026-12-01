---
name: simulation-dashboard
description: Builds the Blackjack21 Strategy Lab screen - rules and strategy configuration form, hands and seed inputs, run and cancel with live progress, and results comparing strategies by EV per hand with 95 percent confidence intervals, standard deviation, outcome breakdown and bankroll curves in glass-friendly charts. Use when building or changing the Lab, its charts, or how simulation results are presented.
---

# Simulation Dashboard (Nova)

Data contract: `SimConfig` and `SimResult` (skill `interface-contracts`). Worker wiring: skill `web-worker-integration`. Statistics meanings come from Vance (simulation-statistics); plain-language framing from Juni (data-storytelling-ux).

## Screen structure
1. **Configure:** rules presets ("Vegas 6-deck S17 3:2", "6:5 trap", custom), strategies multi-select (Basic, Hi-Lo + ramp, Martingale, Flat...), hands (10k / 100k / 1M), seed (random with "lock" toggle), starting bankroll.
2. **Run:** primary Run button; progress bar + hands/sec + live EV counter; Cancel.
3. **Results:**
   - Headline sentence first (e.g. "Hi-Lo with a 1-8 spread won 0.9 units per 100 hands more than Basic Strategy").
   - Comparison table: strategy, EV/hand (units and % of wager), 95% CI, SD, win/loss/push %, max drawdown.
   - Bankroll chart: one line per strategy over hands (sampled series).
   - EV bar chart with CI error bars; mark the zero line clearly.
   - "Is this difference real?" note when CIs overlap.

## Rules
- Same seed for all strategies in one run (common random numbers) - display it so runs are reproducible.
- Format numbers consistently: EV as % with 2 decimals; units with 2 decimals; hands with thousands separators.
- Charts: lazy-load the chart library; colors from Lumen's data-viz palette; legible in light and dark; provide the table as the accessible equivalent of each chart.
- Never claim a strategy "beats the house" unless the CI is entirely above zero.

## Checklist
```
- [ ] Form validation (hands > 0, at least one strategy)
- [ ] Progress + cancel work; UI stays responsive
- [ ] Results headline, table, bankroll chart, EV chart
- [ ] Empty, running, error, cancelled states (Juni's inventory)
- [ ] Export results as JSON/CSV (download)
```

Handoff: -> Vera (e2e-testing, performance-testing); Vance reviews the presentation of statistics.
