---
name: api-shoe-client
description: Implements ApiShoe, the Blackjack21 ShoeProvider backed by the Deck of Cards API - shoe creation, batched draws, success and HTTP checks, retry with backoff, deck-expiry recovery, cut-card tracking from the remaining field, and automatic fallback to LocalShoe when the API is unavailable. Use when writing src/shoe/ApiShoe.ts, handling API failures in Play mode, or testing network error paths.
---

# API shoe client — ApiShoe (owner: Dex)

File: `src/shoe/ApiShoe.ts`. Used **only** by Play mode. Never used by the simulator. API facts: see the `deck-of-cards-api` skill.

## Behaviour contract

| Situation | Behaviour |
|---|---|
| `newShoe(decks)` | `GET deck/new/shuffle/?deck_count=decks`; store `deck_id`, `total = decks*52` |
| `draw(n)` | `GET deck/{id}/draw/?count=n`; require `success` and `cards.length === n` |
| `remaining()` | last `remaining` from the API (sync, cached) |
| `needsReshuffle()` | `total − remaining ≥ floor(total × penetration)` |
| `reshuffle()` | `GET deck/{id}/shuffle/` (full rebuild) — only between rounds |
| 404 / expired | create a new shoe transparently, emit `shoe:replaced` event (UI shows a subtle toast) |
| network error / 5xx / non-JSON | retry 2× with backoff 300 ms → 900 ms; then **fall back to LocalShoe** for the rest of the session, emit `shoe:fallback` |
| `success:false` on draw | treat as fatal for this shoe: discard partial cards, reshuffle, and surface an error state (should never happen if reshuffle-at-cut is correct) |

Timeouts: `AbortController` at 5 s per request (the API is a single small server; 5 s covers slow mobile networks without freezing the table).

## Skeleton

```ts
export class ApiShoe implements ShoeProvider {
  private id = ''; private total = 0; private left = 0; private fallback?: LocalShoe;
  constructor(private base = 'https://deckofcardsapi.com/api/', private rules: RulesConfig, private events: Emitter) {}
  async newShoe(decks: number) {
    const r = await this.call(`deck/new/shuffle/?deck_count=${decks}`);
    this.id = r.deck_id; this.total = decks * 52; this.left = r.remaining;
  }
  async draw(n: number) {
    if (this.fallback) return this.fallback.draw(n);
    try {
      const r = await this.call(`deck/${this.id}/draw/?count=${n}`);
      if (r.cards!.length !== n) throw new ApiError('short-draw', 200, r);
      this.left = r.remaining; return r.cards!;
    } catch (e) { return this.recover(e, n); }
  }
  // call(): fetch + timeout + JSON guard + success check + retry (see deck-of-cards-api)
  // recover(): expired → newShoe + redraw; otherwise switch to LocalShoe(seed = Date.now()) and emit 'shoe:fallback'
}
```

`base` is injectable so Harbor can point it at a Netlify Function proxy (`/api/deck/`) without code changes, and tests can point it at a mock.

## Tests (mock `fetch`)

```
- [ ] happy path: new shoe, 4-card deal, remaining decrements
- [ ] 404 on draw → new shoe created, draw succeeds, 'shoe:replaced' emitted
- [ ] 2 network failures then success → no fallback
- [ ] 3 failures → LocalShoe fallback, 'shoe:fallback' emitted, later draws never call fetch
- [ ] success:false with partial cards → error state, no partial cards used
- [ ] HTML 500 body → handled as non-JSON error
```

**Handoff:** Nova renders `shoe:replaced` / `shoe:fallback` per Juni's state specs; Vera runs the api-failure-testing suite.
