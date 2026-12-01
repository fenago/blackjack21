# Blackjack Integration Notes

How to use the Deck of Cards API for a blackjack game built to **try out playing and betting strategies**.

## 1. Mapping blackjack onto the API

| Blackjack concept | API approach |
|---|---|
| Shoe (6 or 8 decks) | `GET /api/deck/new/shuffle/?deck_count=6` and keep the `deck_id` |
| Deal | `GET /api/deck/{id}/draw/?count=4` (P, D, P, D), then split the cards client-side |
| Hit / double / split card | `GET /api/deck/{id}/draw/?count=1` |
| Burn card | Draw 1 and throw it away (count it if the strategy allows) |
| Player and dealer hands | **Client-side arrays.** Don't use API piles (they break with more than 1 deck) |
| Discard tray | Client-side array |
| Cut card / penetration | Compare `remaining` with the shoe size, e.g. reshuffle when `remaining < 312 * 0.25` |
| Reshuffle | `GET /api/deck/{id}/shuffle/` (rebuilds and shuffles the full shoe) |
| Card images | `card.image` (PNG) or `card.images.svg`. Card back: `/static/img/back.png` |

### Card value function

```js
function bjValue(card) {            // card.value from API
  if (card.value === 'ACE') return 11;           // soft; reduce to 1 as needed
  if (['KING','QUEEN','JACK','10'].includes(card.value)) return 10;
  return Number(card.value);        // "2".."9"
}
// Or from the code: code[0] === '0' means TEN (not '1','0').
```

### Hi-Lo running count (for card-counting experiments)

```js
function hiLo(code) {
  const r = code[0];
  if ('23456'.includes(r)) return +1;
  if ('A0JQK'.includes(r)) return -1;
  return 0;                          // 7, 8, 9
}
// true count = running / (remaining / 52)  ← `remaining` comes free on every draw
```

## 2. Problems to plan around

1. **Piles are broken for multi-deck shoes.** Adding cards fails silently. Keep all hand and discard state in our code.
2. **A short draw still deals cards.** If `count` is more than `remaining`, you get `success:false` *plus* the leftover cards. Reshuffle at the cut card well before the shoe runs out.
3. **Errors may come back as HTTP 200.** Always check `success`. Expect 404 for expired decks (2 weeks with no activity), and 500 HTML pages for bad pile calls.
4. **Ten is `0` in codes** (`0H` = 10♥), but `"10"` in `value`.
5. **Ace of Diamonds image** is `aceDiamonds.png`. Use the response's `image` field.
6. **Shuffles can't be seeded or reproduced.** Running "the same shoe" under two strategies is impossible through the API. You could use a partial-deck `cards=` list to build specific test scenarios, but even that gets shuffled. Use an unshuffled `/api/deck/new/?cards=...` to get a known order.
7. **Latency.** Every hit is a network round-trip (~100–300 ms). That's fine for a person playing, but far too slow for simulations.
8. **No SLA.** It's a free hobby service and could go down or change. Keep a fallback.

## 3. Recommended architecture

Strategy experiments need **hundreds of thousands to millions of hands** to get past variance (blackjack's standard deviation is about 1.15 units per hand, so telling apart edges around 0.5% takes millions of hands). A free public API can't handle that, and we shouldn't try.

```
            ┌──────────────────────────────┐
            │  Game engine (pure logic)    │
            │  rules, hand eval, payouts,  │
            │  strategy plug-ins, counting │
            └──────────────┬───────────────┘
                           │  ShoeProvider interface
          ┌────────────────┴─────────────────┐
          │                                  │
┌─────────▼──────────┐            ┌──────────▼──────────┐
│ ApiShoe            │            │ LocalShoe           │
│ deckofcardsapi.com │            │ seeded RNG,         │
│ (interactive play, │            │ same card shape     │
│  real card images) │            │ (simulation, tests) │
└────────────────────┘            └─────────────────────┘
```

- **`ShoeProvider` interface:** `newShoe(decks)`, `draw(n) → Card[]`, `remaining()`, `reshuffle()`.
- **`LocalShoe`** returns objects with the **same shape as the API's Card** (`code`, `value`, `suit`, `image`), so the engine and UI can't tell the two apart. Image URLs can still point at the API's static images (or local copies).
- **Seeded RNG** in `LocalShoe` makes runs repeatable: play the exact same shoe under Basic Strategy vs. Hi-Lo vs. another approach, which cuts variance a lot when comparing.
- Optional: self-host the API (Docker, MIT license) if we want the real API server without public limits.

## 4. Strategy experiment ideas the design should support

- Basic strategy (H17 vs S17, DAS, surrender, 3:2 vs 6:5)
- Card counting: Hi-Lo, KO, Omega II, with bet spreads based on true count
- Deviations (Illustrious 18, Fab 4 surrenders)
- Penetration and deck-count sensitivity (1 / 2 / 6 / 8 decks)
- Betting systems (Martingale, Paroli, flat) to show they don't change the expected value
- Output: EV per hand, standard deviation, risk of ruin, bankroll curves

## 5. Example API flow for one round

```
POST /api/deck/new/shuffle/?deck_count=6     → deck_id, remaining 312
GET  /api/deck/{id}/draw/?count=4            → P1, D1, P2, D2 (D2 = hole card)
GET  /api/deck/{id}/draw/?count=1            → player hits
...                                           → dealer draws per rules
if remaining < cutPoint:
GET  /api/deck/{id}/shuffle/                 → fresh 312-card shoe
```
