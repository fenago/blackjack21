# LAB-04: Bankroll chart
_Priority: Must · Persona: Curious Strategist · Status: ready_

**As** the Curious Strategist, **I want** to see each strategy's cumulative bankroll over the run, **so that** I can see swings, not just averages.

## Acceptance criteria
1. **Given** a finished run **Then** a line chart shows cumulative net result (units) vs hands played, one line per strategy, each directly labelled.
2. **Given** a 1M-hand run **Then** the chart renders in under 1 s after results arrive (data downsampled to ≤ 1,000 points per line).
3. **Given** Basic + Martingale is in the run **Then** its line visibly reflects large drawdowns (no smoothing that hides them).
4. Series colors are color-blind safe and distinguishable in dark and light themes; lines are also distinguishable without color (labels or dash patterns).
5. **Given** a screen reader **Then** a text summary or data table alternative gives the final net result and the lowest point per strategy.
6. **Given** reduced motion **Then** the chart appears without draw-in animation.

## Rules / specs
- Chart style: data-viz-styling - Lumen; Ruin/stop rules: decisions-needed D5

## Out of scope
- Multiple sample paths, zoom/pan, distribution histograms
