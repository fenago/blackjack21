---
name: deck-of-cards-api
description: Distilled facts, card-code mapping and pitfalls for the Deck of Cards API (deckofcardsapi.com) as used by Blackjack21 - creating a multi-deck shoe, drawing, reshuffling, deck expiry, error shapes, and why piles must not be used. Use when writing or reviewing ApiShoe, any fetch to deckofcardsapi.com, card image handling, or architecture decisions that involve the API.
---

# Deck of Cards API (shared: Dex, Kai)

Full endpoint details: [reference.md](reference.md). Original research: `docs/deck-of-cards-api.md`, `docs/blackjack-integration-notes.md`.

## The only calls Blackjack21 needs

| Purpose | Call |
|---|---|
| New shoe | `GET https://deckofcardsapi.com/api/deck/new/shuffle/?deck_count=6` → `deck_id`, `remaining` |
| Draw | `GET /api/deck/{deck_id}/draw/?count=N` → `cards[]`, `remaining` |
| Reshuffle whole shoe | `GET /api/deck/{deck_id}/shuffle/` (rebuilds all `deck_count` decks, clears piles) |
| Is deck alive? | `GET /api/deck/{deck_id}/` → `remaining` or 404 |

Free, no key, CORS `*`. `deck_count` 1–20. Decks expire after 2 weeks idle.

## Card mapping

`code` = rank + suit. Rank `0` = **ten** (`value: "10"`), `A/J/Q/K` → `ACE/JACK/QUEEN/KING`. Suits S D C H. Use `card.image` / `card.images.svg` as given — the Ace of Diamonds image is `aceDiamonds.png`, not `AD.png`. Back: `https://deckofcardsapi.com/static/img/back.png`.

```ts
export const rankOf = (code: string) => code[0] === '0' ? '10' : code[0]; // 'A','2'..'9','10','J','Q','K'
export const bjValue = (code: string) => {
  const r = code[0];
  return r === 'A' ? 11 : 'JQK0'.includes(r) ? 10 : Number(r);
};
```

## Pitfalls (each has bitten someone)

1. **Piles do not work with >1 deck** — adds are silently ignored when another copy of the card is still in the stack. Keep hands and discards in our own state. Never call `/pile/`.
2. **HTTP 200 can be an error.** Always check `success === true`. Over-draw returns `success:false` **and still deals the remaining cards**.
3. **404** = unknown/expired `deck_id` → create a new shoe (or fall back to LocalShoe).
4. Bad pile calls return **500 HTML**, not JSON — wrap `res.json()` in try/catch.
5. Server shuffle is unseeded (Python `random.shuffle`) → no reproducibility. Simulations use LocalShoe, never the API.
6. One network round-trip per draw. Batch the initial deal (`count=4`) and never call the API from the simulation worker.
7. `/return/` appends to the bottom unshuffled and also breaks with multiple decks — don't use it; reshuffle the whole shoe at the cut card instead.

## Response guard

```ts
type ApiResp = { success: boolean; deck_id: string; remaining: number; cards?: Card[]; error?: string };
async function call(url: string): Promise<ApiResp> {
  const res = await fetch(url);
  let body: ApiResp;
  try { body = await res.json(); } catch { throw new ApiError('non-json', res.status); }
  if (res.status === 404) throw new ApiError('expired', 404);
  if (!body.success) throw new ApiError(body.error ?? 'unknown', res.status, body);
  return body;
}
```

**Handoff:** Kai owns any decision to proxy/cache via a Netlify Function; Dex owns `src/shoe/ApiShoe.ts` (see api-shoe-client).
