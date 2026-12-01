---
name: seeded-rng-shoe
description: Implements LocalShoe, the seeded and reproducible multi-deck shoe for Blackjack21 simulations and tests - a 32-bit seeded PRNG, unbiased Fisher-Yates shuffle, cut card and penetration, reshuffle between rounds, and Deck-of-Cards-API-shaped card objects. Use when writing src/shoe/LocalShoe.ts, needing reproducible shoes, building rigged test shoes, or debugging shuffle bias.
---

# Seeded RNG shoe — LocalShoe (owner: Dex)

File: `src/shoe/LocalShoe.ts`. Implements `ShoeProvider` synchronously under the hood (methods still return Promises for interface parity; the simulator can call `drawSync`).

## PRNG: sfc32 seeded via splitmix32

```ts
export function splitmix32(a: number) {
  return () => { a |= 0; a = (a + 0x9e3779b9) | 0;
    let t = a ^ (a >>> 16); t = Math.imul(t, 0x21f0aaad);
    t ^= t >>> 15; t = Math.imul(t, 0x735a2d97); return ((t ^= t >>> 15) >>> 0); };
}
export function sfc32(seed: number) {
  const sm = splitmix32(seed);
  let a = sm(), b = sm(), c = sm(), d = sm();
  return () => {                                   // uint32
    const t = (((a + b) | 0) + d) | 0; d = (d + 1) | 0;
    a = b ^ (b >>> 9); b = (c + (c << 3)) | 0; c = (c << 21) | (c >>> 11); c = (c + t) | 0;
    return t >>> 0;
  };
}
// unbiased integer in [0, n) — rejection sampling, no modulo bias
export function randInt(rng: () => number, n: number) {
  const limit = 0x1_0000_0000 - (0x1_0000_0000 % n);
  let x; do { x = rng(); } while (x >= limit); return x % n;
}
```

Do not use `Math.random()` anywhere in engine/sim code (lint rule). Each shoe gets its own seed: `seed = hash(sessionSeed, shoeIndex)` so shoe N is reproducible without replaying shoes 0..N−1.

## Shuffle and cards

```ts
for (let i = cards.length - 1; i > 0; i--) { const j = randInt(rng, i + 1); [cards[i], cards[j]] = [cards[j], cards[i]]; }
```

Build cards in the exact API shape (`code`, `value`, `suit`, `image`, `images`) — reuse the image URL rule including `aceDiamonds` for AD. For the simulator, use a compact `Uint8Array` of ranks internally and only materialize `Card` objects at the UI boundary (performance).

## Cut card

- `cutIndex = floor(decks × 52 × penetration)`; `needsReshuffle()` is true once `dealt ≥ cutIndex`.
- The engine calls `reshuffle()` only in ROUND_OVER. Mid-round the shoe keeps dealing past the cut card.
- Guard: if the shoe actually runs out mid-round (only possible with extreme penetration), throw — never silently wrap.

## Rigged shoes for tests

`LocalShoe.fromCodes(['AS','0H','6D', ...])` deals exactly that order (top first). Use it for every deterministic engine test (split aces, dealer BJ, etc.).

## Checks

```
- [ ] Same seed → identical first 312 cards (test)
- [ ] Chi-square on position of AS over 100k shuffles ≈ uniform (test, tolerant threshold)
- [ ] remaining() + dealt === decks × 52 always
- [ ] needsReshuffle flips exactly at cutIndex
```

**Handoff:** used by batch-simulation and all engine tests; ApiShoe falls back to it (api-shoe-client).
