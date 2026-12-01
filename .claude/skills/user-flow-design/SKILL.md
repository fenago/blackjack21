---
name: user-flow-design
description: Designs step-by-step user flows for Blackjack21 (play a hand, split and double, insurance, coach hints, configure rules, run and compare simulations, recover from API errors) as Mermaid flowcharts with entry points, decisions, states and exits in docs/ux/flows/. Use when specifying how a task works end to end, before UI design or implementation, or when a flow has edge cases to cover.
---

# User flow design (Juni)

Output: one file per flow in `docs/ux/flows/` (e.g. `play-hand.md`, `split.md`, `lab-run.md`, `api-error.md`).

## Required flows for the PoC
1. Play a hand (deal → decisions → dealer → settle → next hand)
2. Double down and split (incl. split aces, re-split limits from Vance's rules spec)
3. Insurance / dealer peek
4. Coach: hint after a non-optimal move
5. Lab: configure → run → results → compare → change one variable → re-run
6. Error recovery: API slow, deck expired (404), API down → fallback to local shoe

## Flow file template
````markdown
# Flow: Play a hand
**Persona/job:** Curious Strategist — "play one hand fast"
**Entry:** Play screen loaded, bet set  **Exit:** settled, Deal enabled
```mermaid
flowchart TD
  A[Tap Deal] --> B{Dealer upcard Ace?}
  B -- yes --> C[Offer insurance] --> D
  B -- no --> D{Player blackjack?}
  D -- yes --> E[Pay 3:2 → celebration] --> Z[Ready for next hand]
  D -- no --> F[Show actions: Hit/Stand/Double/Split]
```
**States touched:** loading-deal, player-turn, dealer-turn, settled (see docs/ux/states.md)
**Micro-interactions:** card-deal, chip-bet, result-reveal (see docs/ux/micro-interactions.md)
**Rules source:** Vance's rules spec section X
**Edge cases:** ...
**Acceptance criteria:** see docs/ux/acceptance-criteria.md#play-hand
````

## Rules
- Game logic decisions (when insurance is offered, split rules) come from Vance's spec — link it, never invent rules.
- Every decision diamond has every branch drawn; every flow has an error branch.
- Only actions valid in the current state are enabled; disabled buttons explain why on hover/focus.
- Count taps: a standard hand must be playable in ≤ 3 taps after Deal.

## Validate → fix → repeat
Walk each flow against the personas and the rules spec; if any branch is missing or a step has no state/micro-interaction reference, fix it before handing off.

Handoff: Lumen (screens), Nova and Dex (state machine alignment), Vera (test paths).
