---
name: card-counting-engine
description: Implements the Blackjack21 counting engine - pluggable tag tables (Hi-Lo, KO, Omega II), running count, true count with configurable rounding and deck estimation, KO initial running count, reset on reshuffle, and the CountSnapshot passed to strategies. Use when writing src/engine/count.ts, wiring counts into strategies or the coach UI, or testing count accuracy.
---

# Card counting engine (owner: Dex)

File: `src/engine/count.ts`. Tag values and conversion rules come from Vance's `card-counting-systems` skill — do not invent tags.

## Implementation

```ts
type Rank = 'A'|'2'|'3'|'4'|'5'|'6'|'7'|'8'|'9'|'T';
export interface CountSystem { id: 'hilo'|'ko'|'omega2'; tags: Record<Rank, number>; balanced: boolean; irc?: (decks: number) => number }

export const SYSTEMS: Record<string, CountSystem> = {
  hilo:   { id: 'hilo', balanced: true,  tags: { A:-1, '2':1, '3':1, '4':1, '5':1, '6':1, '7':0, '8':0, '9':0, T:-1 } },
  ko:     { id: 'ko',   balanced: false, tags: { A:-1, '2':1, '3':1, '4':1, '5':1, '6':1, '7':1, '8':0, '9':0, T:-1 }, irc: d => 4 - 4 * d },
  omega2: { id: 'omega2', balanced: true, tags: { A:0, '2':1, '3':1, '4':2, '5':2, '6':2, '7':1, '8':0, '9':-1, T:-2 } },
};

const rankOf = (code: string): Rank => ('0JQK'.includes(code[0]) ? 'T' : code[0]) as Rank;

export class Counter {
  running = 0;
  constructor(private sys: CountSystem, private decks: number, private rounding: 'trunc'|'floor'|'round' = 'trunc',
              private estimation: 'exact'|'half' = 'exact') { this.reset(); }
  reset() { this.running = this.sys.irc?.(this.decks) ?? 0; }
  see(code: string) { this.running += this.sys.tags[rankOf(code)]; }
  snapshot(cardsRemaining: number): CountSnapshot {
    let decksLeft = cardsRemaining / 52;
    if (this.estimation === 'half') decksLeft = Math.max(0.5, Math.round(decksLeft * 2) / 2);
    const raw = this.sys.balanced ? this.running / Math.max(decksLeft, 0.25) : this.running;
    const tc = this.rounding === 'trunc' ? Math.trunc(raw) : this.rounding === 'floor' ? Math.floor(raw) : Math.round(raw);
    return { system: this.sys.id, running: this.running, true: tc, trueExact: raw, decksRemaining: decksLeft };
  }
}
```

Note: for KO, `true` holds the running count (unbalanced systems bet on RC); strategies read `count.true` uniformly.

## When cards are "seen"

- Feed `see()` with every card in `RoundResult.cardsSeen` after the round (player cards, dealer cards including hole card).
- Within a round, strategies get a snapshot that includes cards visible so far (player cards + dealer upcard) — needed for insurance and deviations. Keep a per-round temporary counter or count visible cards incrementally; the hole card is counted only once revealed.
- `reset()` on every reshuffle.

## Tests

```
- [ ] Full 6-deck shoe through Hi-Lo ends at running 0; Omega II ends at 0; KO ends at 4 (−20 + 24)
- [ ] TC with 156 cards left and RC +6 = +2 (trunc); RC −5 → −1 (trunc) vs −2 (floor)
- [ ] KO IRC for 1, 2, 6, 8 decks = 0, −4, −20, −28
- [ ] Ten codes '0','J','Q','K' all map to T
```

**Handoff:** snapshots → strategy-plugin-api; Nova shows RC/TC in coach mode; Vera validates against hand-computed shoes.
