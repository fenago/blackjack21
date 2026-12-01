# Deck of Cards API: Reference

- **Base URL:** `https://deckofcardsapi.com/api/`
- **Auth:** none. **Cost:** free. **Format:** JSON (`application/json`)
- **Methods:** every endpoint accepts `GET` *or* `POST`. Parameters can go in the query string (GET) or the form body (POST).
- **CORS:** every response sets `Access-Control-Allow-Origin: *`, so browser `fetch()` works with no proxy.
- **Rate limit:** none is published. The docs only ask callers to "be polite": cache results and don't hammer the server.
- **Deck lifetime:** a deck is deleted after **2 weeks with no activity**. Any action resets the timer.
- **Trailing slash:** all paths end in `/`. Keep it (Django URL patterns).

---

## Card model

### Card codes

A card code is 2 characters (case-insensitive on input): **value + suit**.

| Value char | Meaning | `value` field in response |
|---|---|---|
| `A` | Ace | `"ACE"` |
| `2`–`9` | Pips | `"2"` … `"9"` |
| `0` | **Ten** (zero, not `10`) | `"10"` |
| `J` / `Q` / `K` | Face | `"JACK"` / `"QUEEN"` / `"KING"` |
| `X` | Joker (only if enabled) | `"JOKER"` |

| Suit char | `suit` field |
|---|---|
| `S` | `"SPADES"` |
| `D` | `"DIAMONDS"` |
| `C` | `"CLUBS"` |
| `H` | `"HEARTS"` |
| `1` / `2` | Joker colours `"BLACK"` / `"RED"` (codes `X1`, `X2`) |

Unshuffled order: A–K of Spades, then Diamonds, then Clubs, then Hearts.

### Card object

```json
{
  "code": "KS",
  "image": "https://deckofcardsapi.com/static/img/KS.png",
  "images": {
    "svg": "https://deckofcardsapi.com/static/img/KS.svg",
    "png": "https://deckofcardsapi.com/static/img/KS.png"
  },
  "value": "KING",
  "suit": "SPADES"
}
```

- Image URL pattern: `https://deckofcardsapi.com/static/img/{CODE}.png|.svg`
- **Exception:** the Ace of Diamonds uses `aceDiamonds.png` / `aceDiamonds.svg`, not `AD.png`. Always use the `image`/`images` fields; don't build the URLs yourself.
- Card back: `https://deckofcardsapi.com/static/img/back.png`
- Cards listed in piles (older responses) may lack the `images` object. Rely on `code` first.

### Standard response envelope

```json
{ "success": true, "deck_id": "3p40paa87x90", "remaining": 52, ... }
```

- `deck_id`: 12 random lowercase letters and digits. You need it for every call after the first.
- `remaining`: cards left in the **main stack** (the undrawn shoe). It does not count cards in piles.
- On failure: `{"success": false, "error": "<message>"}`.

---

## Endpoints

### 1. Create a new deck (unshuffled)

`GET /api/deck/new/`

| Param | Default | Notes |
|---|---|---|
| `deck_count` | 1 | 1–20 |
| `jokers_enabled` | false | `true` adds `X1`, `X2` to *each* deck |
| `cards` | all 52 | Comma-separated codes for a partial deck |

Response: `{success, deck_id, shuffled: false, remaining}`

### 2. Create a new shuffled deck

`GET /api/deck/new/shuffle/?deck_count=6`

Same parameters as #1. Response: `{success, deck_id, shuffled: true, remaining: 312}`

### 3. Draw cards

`GET /api/deck/{deck_id}/draw/?count=2`

| Param | Default | Notes |
|---|---|---|
| `count` | 1 | Number of cards to draw from the **top** of the stack |

- Use `new` as the deck_id (`/api/deck/new/draw/?count=2`) to create, shuffle, and draw in **one request**. It also accepts `deck_count` and `jokers_enabled`.
- Response: `{success, deck_id, cards: [Card...], remaining}`
- **If `count` is more than `remaining`:** the API returns `success: false` with `error: "Not enough cards remaining to draw N additional"` **but still deals and removes whatever cards were left.** Check `cards.length`, not just `success`.

### 4. Reshuffle an existing deck

`GET /api/deck/{deck_id}/shuffle/`

- **Default:** rebuilds the full deck (same `deck_count`, same partial-deck contents, same joker setting), **clears all piles**, and shuffles. All drawn cards come back.
- `?remaining=true`: shuffles **only the cards still in the stack**. Drawn cards and piles are left alone.
- Response: `{success, deck_id, shuffled: true, remaining}`

### 5. Deck info (not in the docs)

`GET /api/deck/{deck_id}/`

Response: `{success, deck_id, remaining, shuffled}`. A cheap way to check if a deck still exists or how much of the shoe is left.

### 6. Partial deck

`GET /api/deck/new/shuffle/?cards=AS,2S,KS,AD,2D,KD`

- Invalid codes are silently dropped.
- The subset is saved, so later `/shuffle/` calls rebuild the **same subset**.
- Works with `deck_count` (the subset is repeated N times). Useful for **rigged-shoe testing**, e.g. a shoe of only tens and aces.

### 7. Piles (named card groups: hands, discard, etc.)

| Action | Endpoint | Params |
|---|---|---|
| Add to pile (creates it) | `/api/deck/{id}/pile/{name}/add/` | `cards=AS,2S` (required) |
| List one pile | `/api/deck/{id}/pile/{name}/list/` | none |
| List **all** piles (not in docs, added Jul 2025) | `/api/deck/{id}/pile/list/` | none |
| Shuffle a pile | `/api/deck/{id}/pile/{name}/shuffle/` | none |
| Draw from pile (top) | `/api/deck/{id}/pile/{name}/draw/` | `count=N` or `cards=AS,2S` |
| Draw from bottom | `/api/deck/{id}/pile/{name}/draw/bottom/` | `count=N` |
| Draw random | `/api/deck/{id}/pile/{name}/draw/random/` | `count=N` |
| Return pile to deck | `/api/deck/{id}/pile/{name}/return/` | optional `cards=` |

Pile responses include `piles: { "<name>": { "remaining": N } }`. The `list` endpoint also includes `cards`.

Pile rules (from the source code):
- A card can only be added if it has **already been drawn** (it is not in the main stack). Adding a card moves it out of any other pile.
- Pile "top" is the **last card added**.
- ⚠️ **The docs say piles "will not work with multiple decks."** The source shows why: the add check (`card not in deck.stack`) fails whenever another copy of that card is still in the shoe. In a 6-deck shoe, adding a drawn `KS` to a pile is **silently ignored** while any of the other 5 `KS` are undrawn.
- Calling `shuffle` or `draw` on a pile name that doesn't exist causes a **server error (500)**, not a clean JSON error.

### 8. Return cards to the deck

| Endpoint | Behavior |
|---|---|
| `/api/deck/{id}/return/` | Returns all drawn cards that aren't in piles to the **bottom** of the stack |
| `/api/deck/{id}/return/?cards=AS,2S` | Returns only those cards (if they were drawn and aren't in a pile) |
| `/api/deck/{id}/pile/{name}/return/` | Moves the whole pile back to the stack |
| `/api/deck/{id}/pile/{name}/return/?cards=AS` | Moves only those cards back |

Returned cards are added to the **end of the stack (bottom), not shuffled in**. Call `/shuffle/?remaining=true` afterward if you need them mixed in. Plain `/return/` has the same multi-deck problem as piles (duplicate codes count as "in use").

---

## Errors

| Situation | HTTP | Body |
|---|---|---|
| Unknown / expired deck_id | 404 | `{"success": false, "error": "Deck ID does not exist."}` |
| `deck_count` > 20 | 200 | `{"success": false, "error": "The max number of Decks is 20."}` |
| `deck_count` < 1 | 200 | `{"success": false, "error": "The min number of Decks is 1."}` |
| Draw more than remaining | 200 | `success: false` + partial `cards` + `error` |
| Pile doesn't exist (return) | 404 | `"The pile, X does not exist."` |
| Pile add with no `cards` | 404 | `"You must specify cards to add to the pile."` |
| Pile draw, not enough / missing card | 404 | `"Not enough cards…"` / `"…does not contain the requested cards."` |
| Pile shuffle/draw on missing pile | 500 | HTML error page (not JSON) |

**Takeaway:** some errors come back as HTTP 200, so **always check `success`**. Also handle responses that aren't JSON.

---

## Implementation facts (from source)

- Backend: Python / Django 3.2. State is stored in a database row per deck (`stack`, `piles` as JSON fields).
- Shuffling uses Python's `random.shuffle` (Mersenne Twister). That's fine for games but not cryptographically secure, and it isn't seedable from the client, so **runs can't be reproduced**.
- `draw` takes cards from index 0 of `stack`. `/return/` adds to the end. So "top" = front of the list.
- Old routes (`/api/new/`, `/api/shuffle/`, `/api/draw/{id}/`) still work but are deprecated. Don't use them.
- Self-hosting: `pip install -r requirements.txt && python manage.py migrate && python manage.py runserver`, or `docker build -t deckofcards . && docker run -p 8000:8000 deckofcards`. MIT license.
