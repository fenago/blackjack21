---
name: strategy-deviations
description: Provides the verified Hi-Lo Illustrious 18 and Fab 4 surrender index plays (6-deck, S17 values with H17 differences noted) and a JSON format the engine can apply on top of basic strategy. Use when implementing count-based deviations, building the Hi-Lo with deviations strategy, explaining index plays, or testing that deviations trigger at the right true count.
---

# Strategy deviations (owner: Vance)

All indices are **Hi-Lo true counts**, multi-deck (6D), dealer **S17**. Rule: make the deviation when `TC ≥ index` (for the negative-index stiff hands the same rule holds: stand when TC ≥ index, otherwise hit).

Sources: blackjackinfo.com "Illustrious 18 & Fab 4" (6D S17), cross-checked with bj21.com deviations chart and Henry Tamburin (bjinsider.com newsletter 194). Original research: Don Schlesinger, *Blackjack Attack*.

## Illustrious 18 (in order of value)

| # | Hand | Up | Deviation at TC ≥ index | Index (S17) | H17 note |
|---|---|---|---|---|---|
| 1 | Insurance | A | Take insurance | +3 | same |
| 2 | 16 | 10 | Stand | 0 | same |
| 3 | 15 | 10 | Stand | +4 | same |
| 4 | 10,10 | 5 | Split | +5 | same |
| 5 | 10,10 | 6 | Split | +4 | same |
| 6 | 10 | 10 | Double | +4 | same |
| 7 | 12 | 3 | Stand | +2 | same |
| 8 | 12 | 2 | Stand | +3 | same |
| 9 | 11 | A | Double | +1 | n/a — H17 basic strategy already doubles |
| 10 | 9 | 2 | Double | +1 | same |
| 11 | 10 | A | Double | +4 | +3 (Tamburin) |
| 12 | 9 | 7 | Double | +3 | same |
| 13 | 16 | 9 | Stand | +5 | same |
| 14 | 13 | 2 | Stand (hit below) | −1 | same |
| 15 | 12 | 4 | Stand (hit below) | 0 | same |
| 16 | 12 | 5 | Stand (hit below) | −2 | same |
| 17 | 12 | 6 | Stand (hit below) | −1 | −3 |
| 18 | 13 | 3 | Stand (hit below) | −2 | same |

## Fab 4 (late surrender only)

| Hand | Up | Surrender at TC ≥ | S17 | H17 |
|---|---|---|---|---|
| 14 | 10 | +3 | +3 | +3 |
| 15 | 10 | 0 | 0 | 0 |
| 15 | 9 | +2 | +2 | +2 |
| 15 | A | +1 | +1 | −1 |

Known source disagreement: Tamburin lists 10,10 vs 6 at +5 and 15 vs A at +2; we use the majority (+4, +1) above. Treat these two as configurable.

## Engine JSON (data/strategy/deviations-hilo-s17.json)

```json
{ "system": "hilo", "rules": "6d-s17",
  "plays": [
    { "id": "ins", "hand": "insurance", "up": "A", "index": 3, "action": "INSURE" },
    { "id": "16v10", "hand": "hard16", "up": "10", "index": 0, "action": "S", "else": "H" },
    { "id": "1010v5", "hand": "pair10", "up": "5", "index": 5, "action": "P", "else": "S" }
  ] }
```

Hand keys: `hardN`, `softN`, `pairR`, `insurance`. Fab 4 entries use `"action": "R"` and apply only when surrender is allowed on the first two cards. Deviations override the chart; anything not listed falls back to `basic-strategy-tables`.

Checklist: all 22 entries present · each `else` equals the basic-strategy play · TC rounding matches `card-counting-systems` · Vera has a test per entry at index−1 and index.

**Handoff:** JSON → Dex (strategy-plugin-api), Vera (strategy-validation).
