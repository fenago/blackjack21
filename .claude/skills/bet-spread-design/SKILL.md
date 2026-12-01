---
name: bet-spread-design
description: Designs count-based betting ramps (bet spreads) and bankroll sizing for Blackjack21 counting strategies, expressed as a JSON ramp the engine can execute. Use when creating or tuning a bet spread such as 1-8 or 1-12, mapping true count or KO running count to bet units, choosing a unit size for a bankroll, or explaining why a counting strategy needs a spread to win.
---

# Bet spread design (owner: Vance)

Counting changes the *bet*, not just the play. With flat bets a counter still loses (house edge ~0.4% on our default game); the edge comes from betting more when TC is high.

## Rules of thumb (6-deck, Hi-Lo)

- Each +1 TC adds roughly +0.5% player edge. Player edge ≈ 0 near TC +1 on our default game (house edge 0.40% − 0.5% × TC).
- Bet 1 unit at TC ≤ +1. Ramp starts at TC +2.
- Typical 6-deck spreads: 1–8 (minimum to be meaningful) to 1–12. Wider = higher EV and higher variance.
- Leaving the table/"Wonging out" at TC ≤ −1 is a separate strategy flag (`wongOutBelow`), off by default.

## Ramp JSON (consumed by the strategy's `bet(ctx)`)

```json
{
  "id": "hilo-1-8",
  "driver": "trueCount",
  "rounding": "trunc",
  "unit": 1,
  "steps": [
    { "minCount": -99, "units": 1 },
    { "minCount": 2, "units": 2 },
    { "minCount": 3, "units": 4 },
    { "minCount": 4, "units": 6 },
    { "minCount": 5, "units": 8 }
  ]
}
```

For KO use `"driver": "runningCount"` and step thresholds around the pivot (+4), e.g. start the ramp at the key count chosen by the strategy author.

Engine rule: pick the last step whose `minCount ≤ count`. Bets are placed **before** the deal, using the count after the previous round.

## Bankroll sizing

- Risk of ruin depends on EV per hand (μ) and variance per hand (σ² ≈ 1.3 units² flat-betting; much larger with a spread — measure it in simulation). Use `simulation-statistics` for the formula and report RoR from the sim, not from rules of thumb.
- Starting point for experiments: bankroll = 1,000 × base unit for a 1–8 spread; let the Lab report RoR.

## Design checklist

```
- [ ] Driver (TC or RC) matches the counting system
- [ ] Steps strictly increasing in minCount and non-decreasing in units
- [ ] Spread ratio (max/min units) stated in the id
- [ ] Simulated: EV/hand, SD/hand, RoR at the chosen bankroll, hands simulated
- [ ] Compared against flat-bet basic strategy on the SAME seeded shoes
```

**Handoff:** ramp JSON → Dex (strategy-plugin-api); simulated results → Morgan and Ace for the Lab demo.
