# Deck of Cards API — endpoint reference

## Contents
- Conventions
- Deck endpoints
- Pile endpoints (do not use in Blackjack21)
- Return endpoints (do not use in Blackjack21)
- Errors
- Card object
- Self-hosting

Derived from `docs/deck-of-cards-api.md` (official docs plus server source: `deck/views.py`, `deck/urls.py`, `deck/models.py` in github.com/crobertsbmw/deckofcards).

## Conventions

- Base: `https://deckofcardsapi.com/api/`. Every path ends in `/`.
- GET or POST; params in query string or form body.
- `remaining` counts the undrawn main stack only.
- `deck_id`: 12 chars `[a-z0-9]`. Idle decks are deleted after 2 weeks.

## Deck endpoints

| Endpoint | Params | Response |
|---|---|---|
| `deck/new/` | `deck_count` (1–20, default 1), `jokers_enabled`, `cards` | `{success, deck_id, shuffled:false, remaining}` |
| `deck/new/shuffle/` | same | `{success, deck_id, shuffled:true, remaining}` |
| `deck/new/draw/` | `count`, `deck_count`, `jokers_enabled` | creates + shuffles + draws in one call |
| `deck/{id}/draw/` | `count` (default 1) | `{success, deck_id, cards, remaining}`; draws from index 0 ("top") |
| `deck/{id}/shuffle/` | `remaining=true` optional | default rebuilds full deck (same deck_count, subset, jokers), clears piles; `remaining=true` shuffles only undrawn stack |
| `deck/{id}/` | — | `{success, deck_id, remaining, shuffled}` (undocumented) |

Partial deck: `cards=AS,0H,KD` (invalid codes silently dropped; subset is remembered for later shuffles and multiplied by `deck_count`). Useful for rigged test shoes — but use LocalShoe for deterministic tests instead.

## Pile endpoints (do not use in Blackjack21)

`deck/{id}/pile/{name}/add/?cards=..`, `/list/`, `pile/list/` (all piles), `/shuffle/`, `/draw/` (`count` or `cards`; `/bottom/`, `/random/`), `/return/`. Broken for multi-deck shoes; missing pile on shuffle/draw → HTTP 500.

## Return endpoints (do not use in Blackjack21)

`deck/{id}/return/` (optionally `?cards=`) appends drawn cards to the bottom of the stack without shuffling; same duplicate-code issue with multiple decks.

## Errors

| Case | HTTP | Body |
|---|---|---|
| Unknown/expired deck | 404 | `{"success":false,"error":"Deck ID does not exist."}` |
| deck_count > 20 / < 1 | 200 | `success:false`, "The max number of Decks is 20." / "The min number of Decks is 1." |
| Over-draw | 200 | `success:false`, partial `cards`, "Not enough cards remaining to draw N additional" |
| Pile missing (return) | 404 | "The pile, X does not exist." |
| Pile shuffle/draw on missing pile | 500 | HTML |

## Card object

```json
{ "code": "0H", "value": "10", "suit": "HEARTS",
  "image": "https://deckofcardsapi.com/static/img/0H.png",
  "images": { "svg": "https://deckofcardsapi.com/static/img/0H.svg", "png": "https://deckofcardsapi.com/static/img/0H.png" } }
```

Values: `ACE, 2..9, 10, JACK, QUEEN, KING` (`JOKER` only with jokers). Suits: `SPADES, DIAMONDS, CLUBS, HEARTS`. Ace of Diamonds image: `aceDiamonds.png` / `.svg`.

## Self-hosting

MIT-licensed Django app: `pip install -r requirements.txt && python manage.py migrate && python manage.py runserver`, or `docker build -t deckofcards . && docker run -p 8000:8000 deckofcards`. Not needed for the POC (Netlify only).
