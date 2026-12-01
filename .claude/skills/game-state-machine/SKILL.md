---
name: game-state-machine
description: Defines the Blackjack21 round state machine - betting, dealing, insurance, dealer peek, surrender, player actions across split hands, dealer play and settlement - with state names, legal actions per state, transitions and edge cases. Use when implementing or debugging src/engine/round.ts, deciding which actions are legal, wiring UI buttons to engine actions, or testing round flow.
---

# Game state machine (owner: Dex)

File: `src/engine/round.ts`. The machine is pure: `step(state, event, rules) → state`. Cards come in via events (`DEALT`, `CARD`) so the same machine runs with ApiShoe (UI) and LocalShoe (sim).

## States

```
BETTING → DEALING → INSURANCE? → PEEK? → (ROUND_OVER if dealer BJ)
        → PLAYER_TURN(handIndex) ⇄ (split creates hands)
        → DEALER_TURN → SETTLEMENT → ROUND_OVER → (RESHUFFLE if cut card reached) → BETTING
```

| State | Legal events | Notes |
|---|---|---|
| BETTING | `PLACE_BET(amount)` | Bet chosen from count **before** this round's cards |
| DEALING | `DEALT([p1,d1,p2,d2])` | d2 is the hole card (face down) |
| INSURANCE | `INSURE(amount≤bet/2)`, `DECLINE` | Only if upcard is A |
| PEEK | internal | Only if `dealerPeeks` and upcard A/10; dealer BJ → SETTLEMENT |
| PLAYER_TURN | `HIT`, `STAND`, `DOUBLE`, `SPLIT`, `SURRENDER` | See legality table |
| DEALER_TURN | `CARD(c)` until total ≥ 17 (hit soft 17 if H17) | Skip drawing if all player hands busted/surrendered |
| SETTLEMENT | internal | Produces `RoundResult` |
| ROUND_OVER | `NEXT_ROUND` | Reshuffle check happens here only |

## Action legality (current hand h)

- HIT: total < 21, not split-ace hand (unless `hitSplitAces`), not doubled.
- DOUBLE: exactly 2 cards; `doubleOn` allows the hard total ('any' | '9-11' | '10-11'); if `h.fromSplit` then `doubleAfterSplit`; not split aces.
- SPLIT: `pairRank(h)` not null; `hands.length < maxSplitHands`; if aces and `h.fromSplit` then `resplitAces`.
- SURRENDER: `rules.surrender === 'late'`, 2 cards, `hands.length === 1`, no prior action.
- Auto-advance: hand total 21 → stand; split aces without `hitSplitAces` → one card each then stand.

## Edge cases (each needs a test)

1. Split aces get exactly one card each; A+10 after split pays 1:1 (not blackjack).
2. 21 after split is never blackjack.
3. Player BJ vs dealer BJ = push; insurance pays 2:1 when dealer has BJ.
4. Dealer peek with A or 10 up: dealer BJ ends the round before player acts (no lost doubles/splits).
5. Surrender returns half the bet; unavailable after split/hit or vs dealer BJ.
6. `maxSplitHands` reached → pair plays as hard total.
7. Reshuffle at cut card **between rounds only** — never mid-round, even if the shoe is short (LocalShoe must never run dry mid-round at ≤ 90% penetration).
8. Double = exactly one more card, then the hand stands.

## RoundResult

```ts
interface RoundResult {
  hands: { cards: Card[]; bet: number; doubled: boolean; outcome: 'win'|'loss'|'push'|'blackjack'|'surrender'|'bust'; net: number }[];
  dealer: Card[]; insuranceNet: number; net: number; cardsSeen: Card[];
}
```

`cardsSeen` feeds the counting engine after the round (includes the hole card).

**Handoff:** UI (Nova) dispatches events and renders state; Vera writes one test per edge case.
