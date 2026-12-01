---
name: card-counting-systems
description: Specifies the Hi-Lo, KO (Knock-Out) and Omega II card counting systems for Blackjack21 - verified tag values, balanced vs unbalanced behaviour, running count to true count conversion, deck estimation and insurance triggers. Use when designing or reviewing counting strategies, writing the counting spec for the engine, explaining counting to Dr. Lee, or checking count math in code or tests.
---

# Card counting systems (owner: Vance)

## Tag values (verified)

| Rank | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10/J/Q/K | A | Type |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Hi-Lo | +1 | +1 | +1 | +1 | +1 | 0 | 0 | 0 | −1 | −1 | Balanced, level 1, true count |
| KO | +1 | +1 | +1 | +1 | +1 | **+1** | 0 | 0 | −1 | −1 | Unbalanced, level 1, running count |
| Omega II | +1 | +1 | +2 | +2 | +2 | +1 | 0 | −1 | −2 | 0 | Balanced, level 2, true count, ace side count optional |

Sources: BlackjackPilot "Card Counting Systems Compared" table (Hi-Lo, KO, Omega II rows); Hi-Lo also matches Wizard of Odds' introduction to card counting. Card code mapping: rank = `code[0]` where `'0'` is ten.

Quick sanity: sum of Hi-Lo tags over one deck = 0; Omega II = 0; KO = +4 per deck.

## Conversions

- **Running count (RC):** sum of tags of every card seen (including dealer hole card when revealed and burn cards only if exposed).
- **Decks remaining:** `cardsRemaining / 52`. The API returns `remaining` on every draw; LocalShoe exposes `remaining()`. Real players estimate to the nearest half deck — the simulator uses exact values unless `deckEstimation: 'half'` is set.
- **True count (TC)** for balanced counts: `TC = RC / decksRemaining`. Indices use TC **floored toward −∞ is NOT standard** — use truncation toward zero by default (`Math.trunc`), and make it configurable (`'trunc' | 'floor' | 'round'`), because published index tables differ.
- **KO:** initial running count `IRC = 4 − 4 × decks` (6 decks → −20). Pivot = +4 (RC +4 ≈ TC +4 for any deck count). Bet on RC directly; no TC conversion. Insurance at RC ≥ +3 (6-deck, per BlackjackPilot).
- **Omega II:** convert to TC like Hi-Lo; aces are neutral, so for betting optionally add an ace side count (expected aces = 4 per deck remaining).

## Insurance triggers

Hi-Lo TC ≥ +3 · Omega II TC ≥ +3 (per source table) · KO RC ≥ +3. Never insure in basic strategy.

## Spec template for docs/strategy/counting-spec.md

```markdown
## <System>
Tags: {A:…, 2:…, …, T:…}
Balanced: yes/no · Initial RC: … · Conversion: TC = RC / (remaining/52), rounding: trunc
Bet driver: TC (or RC for KO) → see bet-spread-design
Insurance: … · Deviations: see strategy-deviations (Hi-Lo only)
```

Checklist: tags copied from the table above · per-deck tag sum verified · rounding mode stated · insurance trigger stated · Dex's `card-counting-engine` tests include one fully hand-computed shoe.

**Handoff:** counting-spec.md → Dex (card-counting-engine), Vera (unit-testing); deviations are only published for Hi-Lo (see strategy-deviations).
