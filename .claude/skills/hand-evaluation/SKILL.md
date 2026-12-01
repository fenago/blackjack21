---
name: hand-evaluation
description: Implements and tests blackjack hand evaluation for the Blackjack21 engine - hard and soft totals with ace logic, natural blackjack detection (excluding split hands), busts, pairs and splittable ranks, and dealer totals. Use when writing or reviewing src/engine/hand.ts, debugging a wrong total, or writing hand-evaluation unit tests.
---

# Hand evaluation (owner: Dex)

File: `src/engine/hand.ts`. Pure functions, no I/O, no randomness.

## Reference implementation

```ts
import type { Card } from '../types';

export interface HandValue { total: number; soft: boolean; bust: boolean }

const rank = (c: Card) => (c.code[0] === '0' ? 'T' : c.code[0]);   // 'A','2'..'9','T','J','Q','K'
const points = (c: Card) => { const r = rank(c); return r === 'A' ? 1 : 'TJQK'.includes(r) ? 10 : Number(r); };

export function evaluate(cards: readonly Card[]): HandValue {
  let total = 0, aces = 0;
  for (const c of cards) { total += points(c); if (rank(c) === 'A') aces++; }
  const soft = aces > 0 && total + 10 <= 21;      // at most one ace can count as 11
  if (soft) total += 10;
  return { total, soft, bust: total > 21 };
}

export const isBlackjack = (cards: readonly Card[], fromSplit: boolean) =>
  !fromSplit && cards.length === 2 && evaluate(cards).total === 21;

export const pairRank = (cards: readonly Card[]): string | null => {   // 'A','2'..'9','10' or null
  if (cards.length !== 2) return null;
  const v = (c: Card) => (rank(c) === 'A' ? 'A' : String(points(c)));
  return v(cards[0]) === v(cards[1]) ? v(cards[0]) : null;           // K,Q => '10' pair
};
```

## Rules baked in

- Ten-value cards (T/J/Q/K) are one rank for pairs and for lookup key `"10"`.
- Natural blackjack requires two cards and **not** a split hand (`fromSplit` flag lives on the hand object).
- Dealer soft 17 check: `v.total === 17 && v.soft`.
- Strategy lookup key: `pairs[pairRank]` if splittable and splits remain, else `soft[total]` if soft (total 13–21; soft 12 = A,A → look up as pair or hard? A,A unsplittable → soft 12 → treat as hard 12 row? No: chart rule says hit; use `hard['12']` only if soft-12 row missing — our charts have no soft 12, so **hit A,A that cannot be split**), else `hard[max(total,5)]`.

## Test table (minimum — Vera extends it)

| Cards | total | soft | bj |
|---|---|---|---|
| A,K | 21 | true | true (not from split) |
| A,K from split | 21 | true | false |
| A,A | 12 | true | — |
| A,A,9 | 21 | true | — |
| A,6 | 17 | true | dealer soft 17 |
| A,6,K | 17 | false | — |
| A,A,A,A,6 | 20 | true | — |
| K,Q,2 | 22 | false (bust) | — |
| 0H,5S | 15 | false | — (code '0' = ten) |

Checklist: every row above is a Vitest case · property test: total never > 21 when `soft` is true · ace count 0–8 covered.

**Handoff:** used by game-state-machine and strategy-plugin-api; tests reviewed by Vera.
