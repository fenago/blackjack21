---
name: betting-systems
description: Specifies progressive and flat betting systems (Flat, Martingale, Paroli, and similar) for the Blackjack21 Strategy Lab, including table limits and bankroll stops, and frames the expected result that betting progressions cannot change the house edge. Use when adding a betting-system strategy, designing a Lab comparison of money-management systems, or explaining to Dr. Lee why Martingale does not beat blackjack.
---

# Betting systems (owner: Vance)

Key fact for every comparison: with basic strategy the **EV per unit wagered is unchanged** by any progression that only looks at past results (independent rounds). Progressions only reshape the distribution: frequent small wins, rare large losses. The Lab should show this, not hide it.

## Systems to support

| id | Rule (unit = base bet) | Reset |
|---|---|---|
| `flat` | Always 1 unit | — |
| `martingale` | After a loss, double the last bet; after a win, back to 1 | Hits `tableMax` or bankroll can't cover → reset to 1 (record "busted progression") |
| `paroli` | After a win, double (up to 3 wins in a row), then back to 1; after loss, 1 | After 3-win streak or a loss |
| `dalembert` | Loss: +1 unit; win: −1 unit (min 1) | — |
| `oscars-grind` | Aim +1 unit per series; raise by 1 after a win only if it won't overshoot the target | Series ends at +1 unit profit |

Treat pushes as "no result" (bet unchanged). Blackjack, doubles and splits count as wins/losses by net result of the round.

## Required parameters

`baseUnit`, `tableMin`, `tableMax` (default 500 units — real limits are what break Martingale), `startingBankroll`, `stopLoss`, `stopWin` (optional).

## What the Lab must report per system

- EV per hand **and** EV per unit wagered (the second one stays ≈ −house edge)
- Average bet, max bet reached, % sessions ending in bust, median and 5th/95th percentile session result
- Same seeded shoes and same playing strategy (basic) for every system compared

## Acceptance check

EV per unit wagered for every progression is within the statistical tolerance of flat betting (see `simulation-statistics` for the CI). If not, there is an engine bug (usually: the bet was chosen after seeing cards).

**Handoff:** system specs → Dex (strategy-plugin-api); comparison design → Juni/Nova for the results view; findings → Ace.
