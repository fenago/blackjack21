# Flow: Strategy Lab (configure → run → results → change one thing → re-run)

**Persona/job:** Aspiring Counter, "know whether counting beats basic strategy before investing time". Educator, "one-minute live demo".
**Entry:** `/lab`. **Exit:** results read, or new run started.
**Numbers and verdict wording verified by:** Vance (simulation-statistics). Worker protocol: Kai/Dex.

## Main flow
```mermaid
flowchart TD
  A[Lab opens] --> B{Saved config from last visit?}
  B -- no --> C[Empty state: preset card 'Basic Strategy vs Hi-Lo, 100,000 hands' + Run preset]
  B -- yes --> D[Setup prefilled]
  C --> D
  D --> E{2–4 strategies picked?}
  E -- no --> E1[Run disabled + 'Pick at least 2 strategies to compare'] --> D
  E -- yes --> F[Run]
  F --> G[Running: progress, live EV per strategy, Cancel]
  G --> H{Outcome}
  H -- done --> I[Results reveal]
  H -- Cancel --> J[Cancelled: partial results, labelled partial] --> K
  H -- worker error --> L[Error: settings kept, Retry / Try 100,000 hands] --> D
  I --> K[Change one setting → Run again]
  K --> F
```

## Setup (one panel, top to bottom)
| Control | Type | Default | Rules |
|---|---|---|---|
| Table rules | Select of presets from Vance | "Standard: 6 decks, dealer stands on soft 17, 3:2" | Shows a one-line rule summary under the select |
| Strategies | Checkbox cards (2–4): Basic Strategy · Hi-Lo count (bets 1–8 units) · Mimic the Dealer · Never Bust · Basic + Martingale | Basic + Hi-Lo | 5th pick disabled with "Compare up to 4 at once"; each card has a one-line description |
| Hands to simulate | Segmented: 10,000 · 100,000 · 1,000,000 | 100,000 | 1M shows hint "Most accurate; takes longer" |
| Seed | Number field + "New seed" button | 21 | Hint: "Same seed = same cards, so results repeat" |
| Run | Primary button | — | Disabled with reason while invalid or running |

All strategies play the **same shuffled shoes** (same seed) so differences come from the strategy, not luck. Say so in a hint under Run.
Persist the last config in localStorage (try/catch).

## Running
- Run area turns into: progress bar "312,000 of 1,000,000 hands (31%)", elapsed time, one compact row per strategy with live "Average per hand" number. Cancel is a secondary button next to it.
- Setup controls are disabled (with reason "Running… cancel to change settings").
- UI updates ≤ 5 per second (throttle). Leaving `/lab` does not stop the run; the nav shows "Lab 31%".

## Results (always this order)
1. **Verdict** (one or two sentences, plain language), then the confidence sentence.
2. **Strategy cards** (one per strategy, ordered best → worst): Average per hand (EV) ± 95% range · House edge · Swing per hand (SD). Winner card gets a "Best" label only when its range doesn't overlap the next one.
3. **Bankroll chart:** net units over hands, one line per strategy, direct line labels, "View as table" alternative.
4. **Comparison table:** strategy · EV per hand · 95% range · house edge · SD · win/loss/push % · net units. Below: rules, hands, seed, run time.
5. Footer line: "Simulated results. Winning in a simulation does not mean winning at a real table."

### Verdict templates (Vance to verify)
| Situation | Copy |
|---|---|
| Clear best | "**Hi-Lo count** did best: **+0.62%** per hand. **Basic Strategy** lost **−0.48%**. (100,000 hands)" |
| Ranges overlap | "**Too close to call** after 10,000 hands. Try 1,000,000 hands for a clearer answer." |
| All negative | "Every strategy lost money over 100,000 hands. **Basic Strategy** lost the least: **−0.48%** per hand." |
| Martingale included | add: "Martingale changes how results swing, not the house edge." |
Always show sign, unit and hand count. Never call a winner when ranges overlap.

## Edge cases
- Cancel very early (< 1% done): show "Cancelled before enough hands to show results." and back to setup, no partial numbers.
- Run again with the same seed and settings gives identical results; say so in a tooltip on Seed.
- Web Workers unavailable: Lab error state (states.md); Play unaffected.

## Open questions
1. EV for variable-bet strategies (Hi-Lo, Martingale): % of base unit or of average bet? Vance to define; copy uses "per hand, as % of a 1-unit bet" until decided.
2. Rule presets list beyond the default: Vance.

**States:** `docs/ux/states.md#lab`. **Criteria:** `docs/ux/acceptance-criteria.md#lab`.
