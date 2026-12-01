---
name: blackjack-rules
description: Defines the authoritative Blackjack21 rules specification, the RulesConfig option set, settlement and payout rules, and the project's default rule set (6 decks, S17, DAS, 3:2, peek). Use when writing or reviewing docs/strategy/rules-spec.md, answering any question about how a blackjack rule works (soft 17, double after split, resplitting, split aces, surrender, insurance, peek, penetration, payouts), or when engine code or tests need the exact rule semantics.
---

# Blackjack rules specification (owner: Vance)

Vance is the final authority on rules. Engine code (Dex), UI copy (Nova/Juni) and tests (Vera) must match `docs/strategy/rules-spec.md`, which this skill produces.

## RulesConfig (contract shared with Kai's interfaces)

| Field | Type | Default | Meaning |
|---|---|---|---|
| `decks` | 1–8 | 6 | Decks in the shoe (Deck of Cards API allows up to 20; we cap at 8) |
| `dealerHitsSoft17` | bool | false | false = S17 (stand all 17s), true = H17 |
| `doubleAfterSplit` | bool | true | DAS |
| `doubleOn` | 'any' \| '9-11' \| '10-11' | 'any' | Hard totals allowed for doubling on first two cards |
| `surrender` | 'none' \| 'late' | 'none' | Late surrender = after dealer peek, first two cards only, not after split |
| `blackjackPays` | 1.5 \| 1.2 | 1.5 | 3:2 or 6:5 |
| `maxSplitHands` | 2–4 | 4 | Total hands a player may hold after resplits |
| `resplitAces` | bool | false | RSA |
| `hitSplitAces` | bool | false | false = exactly one card on each split ace |
| `dealerPeeks` | bool | true | US hole-card game: dealer checks for blackjack with A or 10 up |
| `penetration` | 0.5–0.9 | 0.75 | Fraction of shoe dealt before reshuffle (cut card) |

## Round sequence (canonical)

1. Bet placed → deal P, D(up), P, D(hole). Burn card optional (off by default).
2. Dealer upcard A → offer insurance (max half the bet, pays 2:1). "Even money" = insurance on a player blackjack.
3. If `dealerPeeks` and upcard is A or 10-value → peek. Dealer blackjack: resolve immediately (player blackjack pushes; insurance paid). No player actions.
4. Player blackjack (two-card 21, not from a split) vs no dealer blackjack → paid `blackjackPays` × bet immediately.
5. Late surrender offered (if enabled) on first two cards only → lose half bet.
6. Player acts on each hand left to right: hit, stand, double (one card, bet doubled), split (pairs of equal rank; all 10-values count as equal rank for splitting).
7. Dealer reveals hole card; draws until 17+ (hits soft 17 if H17). Dealer does not draw if every player hand busted or surrendered (results unchanged; saves cards only in live play — the simulator may skip it).
8. Settle: bust loses; higher total wins 1:1 (doubled hands 2× stake); equal totals push.

## Rules that are easy to get wrong

- Split aces receive exactly one card each unless `hitSplitAces`; cannot double them (no `hitSplitAces` ⇒ no actions at all).
- A+10 after a split is 21, **not** blackjack — pays 1:1.
- Splitting 10-value cards of different ranks (K,Q) is allowed and treated as a 10,10 pair.
- `maxSplitHands` caps total hands; once reached, a new pair is played as a hard total (A,A as soft 12).
- DAS false ⇒ no doubling on any hand created by splitting.
- Without peek (European no-hole-card), the player loses doubled/split stakes to a dealer blackjack — out of scope for the POC; keep `dealerPeeks: true`.
- Surrender is unavailable after hitting, after splitting, or once the dealer has blackjack.
- Reshuffle happens **between rounds only**, when the cut card has been reached; never mid-round.
- Soft hand: contains an ace counted as 11 without busting. Dealer "soft 17" = A+6, A+2+4, etc.

## Writing rules-spec.md — checklist

```
- [ ] Copy the RulesConfig table and defaults
- [ ] Describe the round sequence with every branch (insurance, peek, surrender, split, double)
- [ ] List payouts: blackjack, win, push, loss, insurance, surrender, doubled hands
- [ ] Include the "easy to get wrong" list verbatim as acceptance notes for Vera
- [ ] Mark out-of-scope rules (side bets, ENHC, double-for-less, Charlie rules)
- [ ] Run the consistency check below; fix and repeat until clean
```

Consistency check: every field in the spec exists in `RulesConfig`; every default equals the one above; each rule maps to the chart set in `basic-strategy-tables` (S17 ↔ multi-deck-s17-das, H17 ↔ multi-deck-h17-das).

**Handoff:** rules-spec.md → Dex (rules-engine, game-state-machine) and Vera (unit-testing); summary → Ace.
