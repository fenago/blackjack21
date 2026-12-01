---
name: basic-strategy-tables
description: Provides verified, machine-readable blackjack basic strategy charts (hard, soft and pair tables for 4-8 decks, S17 and H17, double after split) in a JSON schema, plus a validator script and the rules for collapsing cell codes when a rule is unavailable. Use when publishing charts to data/strategy/, looking up the correct basic-strategy play, implementing or testing a basic strategy player, or checking a chart for errors.
---

# Basic strategy tables (owner: Vance)

## Verified charts (copy these, do not re-type)

| File | Rules |
|---|---|
| [charts/multi-deck-s17-das.json](charts/multi-deck-s17-das.json) | 4–8 decks, S17, DAS, double any two, late-surrender-aware — **project default** |
| [charts/multi-deck-h17-das.json](charts/multi-deck-h17-das.json) | 4–8 decks, H17, DAS, double any two, late-surrender-aware |

Source: Wizard of Odds "4-Deck to 8-Deck Blackjack Strategy" text strategy and its H17 modifications (surrender 15, 8-8 and 17 vs A; double 11 vs A; double soft 18 vs 2; double soft 19 vs 6). Charts are total-dependent (no composition exceptions).

Publish: copy both files to `data/strategy/` unchanged. Never edit a cell without a cited source and Dr. Lee's approval via Ace.

## Schema

```json
{
  "id": "multi-deck-s17-das",
  "name": "...", "source": "...", "rules": { "...": "..." },
  "legend": { "H": "hit", "...": "..." },
  "dealerUpcards": ["2","3","4","5","6","7","8","9","10","A"],
  "hard":  { "5": [10 cells], ..., "21": [...] },
  "soft":  { "13": [...], ..., "21": [...] },
  "pairs": { "2": [...], ..., "10": [...], "A": [...] }
}
```

- Each row has exactly 10 cells aligned with `dealerUpcards`.
- `soft` keys are soft totals: 13 = A,2 … 21 = A,10 (or multi-card soft 21).
- `pairs` keys are the rank; all 10-value pairs use key `"10"`.

## Cell codes and how to collapse them

| Code | Do | If not allowed |
|---|---|---|
| H | hit | — |
| S | stand | — |
| D | double | hit (3+ cards, or `doubleOn` excludes the total, or split hand without DAS) |
| Ds | double | stand |
| P | split | `maxSplitHands` reached → look up the hard total (A,A → soft 12 → hit) |
| Ph | split if DAS | no DAS → hit |
| Rh / Rs / Rp | late surrender | `surrender: 'none'`, not first two cards, or after split → H / S / P |

Lookup order (the engine must follow it): 1) pairs table if the hand is a splittable pair and a split is still allowed; 2) soft table if soft; 3) hard table. Hard totals ≤ 4 cannot occur except 2,2 (pairs) — treat hard 4 as hard 5. Insurance is never part of basic strategy (always decline).

## Validate → fix → repeat

```bash
python3 .claude/skills/basic-strategy-tables/validate_chart.py data/strategy/*.json
python3 .claude/skills/basic-strategy-tables/validate_chart.py --print data/strategy/multi-deck-s17-das.json
```

The validator (stdlib only) checks keys, row coverage, 10 cells per row, legal codes per section, and invariants (always split A/8, never split 10s, stand hard 18+, hit hard ≤ 8, stand soft 20/21). Exit 0 = valid. Fix every reported line and rerun until `OK`.

## Spot checks (memorize — QA asks these)

- 12 vs 2/3 hit; 12 vs 4–6 stand · 16 vs 10 hit (S17, no surrender) · 11 vs A hit in S17, double in H17
- Soft 18: stand vs 2/7/8, double-else-stand vs 3–6, hit vs 9/10/A · 9,9 stand vs 7, 10, A
- 4,4 split only vs 5–6 with DAS · 5,5 = hard 10

**Handoff:** JSON → Dex (strategy-plugin-api) and Vera (strategy-validation); new rule-set request → Ace.
