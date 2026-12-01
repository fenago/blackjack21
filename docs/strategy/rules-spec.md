# Blackjack21 rules specification (first draft)

Owner: Vance (blackjack-strategist), final authority on blackjack correctness.
Consumers: Dex (rules-engine, game-state-machine, batch-simulation), Vera (unit-testing, statistical-verification), Nova/Juni (UI copy).
Companion files: `data/strategy/multi-deck-s17-das.json`, `data/strategy/multi-deck-h17-das.json`, `data/strategy/strategies.json`, `docs/strategy/benchmarks.md`.

> Educational simulator only. Nothing in this project is advice for real-money gambling.

Terms: "must" = required behaviour that Vera tests. Units: 1 unit = the initial bet of the round unless stated otherwise.

## 1. RulesConfig and defaults

| Field | Type | Default | Meaning |
|---|---|---|---|
| `decks` | 1-8 | 6 | Decks in the shoe (the API allows up to 20; we cap at 8) |
| `dealerHitsSoft17` | bool | false | false = S17 (dealer stands on all 17s), true = H17 |
| `doubleAfterSplit` | bool | true | DAS |
| `doubleOn` | 'any' \| '9-11' \| '10-11' | 'any' | Hard totals allowed for doubling on the first two cards ('any' also allows soft doubles) |
| `surrender` | 'none' \| 'late' | 'none' (Lab); **'late' on the Play table** | Late surrender = after the dealer peek, first two cards only, not after a hit or split (section 5a) |
| `blackjackPays` | 1.5 \| 1.2 | 1.5 | 3:2 or 6:5 |
| `maxSplitHands` | 2-4 | 4 | Total hands a player may hold after resplits |
| `resplitAces` | bool | false | RSA |
| `hitSplitAces` | bool | false | false = exactly one card on each split ace |
| `dealerPeeks` | bool | true | US hole-card game: dealer checks for blackjack with an A or 10-value up |
| `penetration` | 0.5-0.9 | 0.75 | Fraction of the shoe dealt before the reshuffle (cut card) |

Draft-only policy flags (not RulesConfig fields): insurance and even money are **not offered** (section 6); burn card off.

### Presets for the Strategy Lab (draft)

| Preset id | Diff from default | Chart |
|---|---|---|
| `6d-s17-das-32` (default) | none | multi-deck-s17-das |
| `6d-h17-das-32` | `dealerHitsSoft17: true` | multi-deck-h17-das |
| `6d-s17-das-65` | `blackjackPays: 1.2` | multi-deck-s17-das |
| `6d-s17-das-ls-32` | `surrender: 'late'` | multi-deck-s17-das (Rh/Rs/Rp cells active) |

**Lab default stays `6d-s17-das-32` (no surrender).** The RulesConfig default `surrender: 'none'` is unchanged.

### Play table default (decision D2, Dr. Lee, 2026-12-01)

The Play table defaults to the default rules **plus late surrender** (`surrender: 'late'`, i.e. the same rules as `6d-s17-das-ls-32`), with a Settings toggle to turn surrender off. Toggle off = `6d-s17-das-32`. The toggle takes effect from the next round, never mid-round. The coach uses the same S17 chart either way; with surrender off the R cells collapse (Rh -> H, Rs -> S, Rp -> P).

Note for UI copy: real 6:5 tables are often H17 as well; our 6:5 preset changes only the payout so the Lab isolates its cost.

## 2. Cards and hand values

- Card ranks come from `code[0]`: `2`-`9`, `0` = ten, `J`, `Q`, `K`, `A`. 10, J, Q, K all count 10.
- Ace counts 11 unless that busts the hand, then 1. A hand is **soft** if it contains an ace currently counted as 11.
- Total > 21 = bust.
- **Natural (blackjack)** = exactly two cards totalling 21 in the player's original, unsplit hand (or the dealer's first two cards). Nothing else is a blackjack.

## 3. Shoe, cut card and reshuffle

- Shoe = `decks x 52` cards. Cut card position: reshuffle is due once `cardsDealt >= penetration x shoeSize` (default 6 decks: 234 of 312 dealt, i.e. `remaining <= 78`).
- The check happens **only between rounds**, before the bet of the next round is accepted. Never reshuffle mid-round. A round that starts before the cut card is played out from the same shoe.
- Reshuffle = all 312 cards back into the shoe (discards and table cards), new shuffle; the Hi-Lo running count resets to 0.
- Safety net (should never happen at penetration <= 0.9 with one seat): if the shoe runs out mid-round, shuffle the discard tray (not cards currently on the table) into a new stock, continue, and log a warning. Vera may assert this never fires in benchmark runs.
- Burn card: off in the draft.

## 4. Round sequence (canonical)

1. **Bet.** The bet is fixed before any card of the round is dealt (strategies decide from information available after the previous round). Bet >= table minimum and <= table maximum and <= bankroll.
2. **Deal** in this exact order (matters for seeded reproducibility): player card 1, dealer upcard, player card 2, dealer hole card (face down).
3. **Insurance:** not offered in the draft (section 6).
4. **Peek** (dealerPeeks = true): if the upcard is A or a 10-value, the dealer checks the hole card.
   - Dealer has blackjack: hole card is revealed, round ends immediately. Player blackjack pushes (0); any other player hand loses the initial bet only (-1). No player actions take place.
   - Otherwise play continues; the hole card stays hidden (and uncounted) until the dealer's turn.
   - Upcard 2-9: no peek; the dealer cannot have blackjack.
5. **Player blackjack** vs no dealer blackjack: paid `blackjackPays x bet` immediately (+1.5 or +1.2). Round ends for the player; the dealer does not draw (hole card is revealed and counted).
6. **Late surrender** (only if `surrender: 'late'`; on by default in Play, in the Lab only in `6d-s17-das-ls-32`): offered after the peek, on the first two cards of the unsplit hand, before any other action. Result -0.5. Full rules in section 5a.
7. **Player actions**, hand by hand from left to right (section 5). Legal actions per hand: Hit, Stand, Double, Split, (Surrender as above).
8. **Dealer turn.** Reveal the hole card. If at least one player hand is still live (not busted, not surrendered), the dealer draws until total >= 17, standing on soft 17 under S17 and hitting soft 17 under H17. If no live hand remains, the dealer does not draw (same behaviour in Play and Lab, so card consumption is identical in both).
9. **Settle** each hand (section 7), move all cards to the discard tray, then run the cut-card check (section 3).

## 5. Player actions in detail

- **Hit:** one card. A hand that reaches 21 is stood automatically. Bust ends the hand (loss, even if the dealer later busts).
- **Stand:** ends the hand.
- **Double:** only on the first two cards of a hand (including a split hand when `doubleAfterSplit`). Stake is doubled (extra stake = the hand's original stake), exactly one more card, then the hand ends. With `doubleOn: 'any'` any two-card total may be doubled, hard or soft. No double-for-less.
- **Split:**
  - Allowed when the hand has exactly two cards of equal **value** (any two 10-value cards, e.g. K,Q, count as a pair), the player holds fewer than `maxSplitHands` (default 4) hands, and the bankroll covers the extra stake.
  - Each new hand carries a stake equal to the original bet.
  - Dealing order: the left hand receives its second card immediately and is played to completion; then the next hand receives its second card, and so on. A resplit inserts the new hand immediately to the right of the hand being split.
  - Resplitting non-ace pairs is allowed up to `maxSplitHands` total hands. Once the cap is reached a new pair is played by its total (A,A as soft 12).
  - **Split aces:** each ace receives exactly one card and the hand ends (no hit, no double, no resplit with the defaults `hitSplitAces: false`, `resplitAces: false`). Ace + ace after a split = soft 12, stands.
  - **21 after a split is not a blackjack**: A + 10-value on a split hand is a plain 21 and pays 1:1. It still beats a dealer 18-20 and pushes a dealer multi-card 21.
  - DAS false: no doubling on any hand created by splitting.
- **Surrender:** see section 5a.

## 5a. Late surrender (`surrender: 'late'`)

- **When:** only after the dealer peek (upcard A or 10-value) has found no blackjack, or with upcard 2-9 (no peek needed). It is never offered against a dealer natural: that round has already ended at step 4, and the player loses the initial bet (-1), not half.
- **Which hand:** only the original hand, on its **first two cards**, as the hand's first action. Not after a hit, not after a double, and not on any hand created by a split (split hands are never first-two-card original hands).
- **Not on a player natural:** a player blackjack is settled at step 5 before surrender is offered.
- **Result:** the player forfeits half the initial bet: net **-0.5** units; the hand is over and counts as "surrendered" (not live) for the dealer-draw rule in step 8. Surrender is final; it cannot be combined with insurance (not offered) or any other action.
- **Strategy:** chart cells Rh/Rs/Rp. S17 chart: surrender hard 16 vs 9, 10, A and hard 15 vs 10. 8,8 is never surrendered under S17 (the pairs table is consulted first and says P). Edge case: if a split is not allowed (bankroll cannot cover the extra stake), 8,8 is played as hard 16 and Rh applies, which is correct (still the first two cards of the unsplit hand).
- **UI:** the Surrender button is enabled only while the conditions above hold (engine `legalActions`), hidden when `surrender: 'none'`.

## 6. Insurance policy (ruling for the draft)

Insurance and even money are **not offered** in the draft, in the Play screen or in the Lab. This is mathematically identical to always declining, which is correct basic strategy (insurance costs about 7.4% of the insurance stake in a 6-deck shoe off the top; it is only correct for a counter at Hi-Lo TC >= +3, a deviation deferred to a later version). The Play screen may show a short note such as "Insurance is not offered in this version" when the upcard is an ace. When insurance is added later it will follow: offered only on an ace upcard, before the peek, max half the bet, pays 2:1; even money = insurance on a player blackjack.

## 7. Payouts (net result per hand, in units of that hand's stake)

| Outcome | Net |
|---|---|
| Player natural, dealer no natural | +1.5 (3:2) or +1.2 (6:5) x initial bet |
| Player natural, dealer natural | 0 (push) |
| Dealer natural, player no natural | -1 x initial bet (peek game: no doubles or splits happened) |
| Win (player higher, or dealer busts and player did not) | +1 x stake |
| Push (equal totals, both <= 21) | 0 |
| Loss (player busts, or dealer higher) | -1 x stake |
| Doubled hand | the same outcomes x 2 (stake doubled) |
| Late surrender | -0.5 x initial bet |
| Insurance | not in the draft |

Payouts are exact; no rounding to chip denominations (a 6:5 payout on 5 is 6; a 3:2 payout on 5 is 7.50). The UI shows two decimals when needed.

Round result = sum over the round's hands. Amount wagered in the round = initial bet + every extra stake from doubles and splits. These two quantities feed EV per round and EV per unit wagered (`simulation-statistics`).

## 8. Strategy decision context

- Basic-strategy decisions use the chart matching the table's soft-17 rule (S17 -> `multi-deck-s17-das`, H17 -> `multi-deck-h17-das`), the lookup order and cell collapse rules in `data/strategy/strategies.json` (`common.chartLookup`).
- The coach on the Play screen shows the collapsed chart action for the current hand (e.g. `Ds` on a three-card soft 18 shows Stand).
- The optional Hi-Lo display on the Play screen shows the running count of cards face up so far (hole card only after reveal), decks remaining = `remaining / 52`, and TC truncated toward zero; it resets on reshuffle.

## 9. Bankroll constraints (Lab and Play)

- A bet larger than the bankroll is not allowed.
- A double or split whose extra stake the bankroll cannot cover is not allowed; strategies then collapse per the chart rules (D -> H, Ds -> S, P -> play the total). Benchmark runs (`benchmarks.md`) use an unlimited bankroll so this never triggers.

## 10. Acceptance notes for Vera (easy to get wrong)

- Split aces receive exactly one card each unless `hitSplitAces`; cannot double them (no `hitSplitAces` means no actions at all).
- A+10 after a split is 21, **not** blackjack: pays 1:1.
- Splitting 10-value cards of different ranks (K,Q) is allowed and treated as a 10,10 pair.
- `maxSplitHands` caps total hands; once reached, a new pair is played as a hard total (A,A as soft 12).
- DAS false means no doubling on any hand created by splitting.
- Without peek (European no-hole-card), the player loses doubled/split stakes to a dealer blackjack: out of scope; keep `dealerPeeks: true`.
- Surrender is unavailable after hitting, after doubling, after splitting, on a player natural, or once the dealer has blackjack (dealer natural: -1, never -0.5). Surrendered hand = -0.5 exactly.
- Play table starts with `surrender: 'late'`; the Lab default preset has `surrender: 'none'`.
- Reshuffle happens **between rounds only**, when the cut card has been reached; never mid-round.
- Soft hand: contains an ace counted as 11 without busting. Dealer "soft 17" = A+6, A+2+4, A+A+5, etc.; H17 dealer hits it, S17 dealer stands.
- Dealer blackjack with peek costs only the initial bet; player blackjack vs dealer blackjack pushes.
- Player bust loses even when the dealer also busts.
- Dealer does not draw when every player hand is busted or surrendered, or after a player natural.
- Deal order is P, D-up, P, D-hole; split hands are completed left to right, second card dealt only when the hand is reached.

## 11. Out of scope (draft)

Side bets, European no-hole-card (ENHC), early surrender, double-for-less, Charlie rules, multiple seats, insurance/even money, burn cards, continuous shuffling machines, hitting/resplitting split aces (fields exist, defaults off; not tested in the draft).

## Sources

- Rule semantics: `.claude/skills/blackjack-rules` (project canon; late surrender = after peek, first two cards, not after split), Wizard of Odds "Blackjack: Rules, Strategy & Odds" (wizardofodds.com/games/blackjack/).
- Charts: Wizard of Odds "4-Deck to 8-Deck Blackjack Strategy" and its H17 modifications, as verified in `.claude/skills/basic-strategy-tables`.
- Insurance cost (~7.4% of the insurance bet off the top, 6 decks): standard combinatorial result, 96 ten-values in 311 unseen cards: EV = 2 x 96/311 - 215/311 = -0.0740 per unit insured (computed here; not a quoted figure).
