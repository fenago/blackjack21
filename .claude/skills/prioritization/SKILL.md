---
name: prioritization
description: Maintains the Blackjack21 backlog (docs/product/backlog.md) as a MoSCoW-ranked table with value, effort and dependencies, and decides what goes into the next build slice. Use when Morgan (product-owner) adds stories, when Ace asks what to build next, or when scope must be cut to ship the POC.
---

# Prioritization

## Backlog template: docs/product/backlog.md

```markdown
# Backlog
_Last updated <date> by Morgan_

| Rank | ID | Story | MoSCoW | Value (1-5) | Effort (S/M/L) | Depends on | Status |
|---|---|---|---|---|---|---|---|
| 1 | PLAY-01 | Deal and play a hand | Must | 5 | M | rules spec, interfaces | ready |
| 2 | LAB-01 | Run basic strategy sim | Must | 5 | M | PLAY-01 engine | draft |
| … |

## Later (not in POC)
- …
```

## Rules

- **Must** = the POC fails its goal without it. **Should** = important, but the demo works without it. **Could** = polish. **Won't (this time)** = goes to "Later".
- Musts are capped so that the first slice is shippable: if Musts don't fit, cut scope inside stories before adding more stories.
- Rank by value ÷ effort within each MoSCoW band, then respect dependencies (specs → engine → UI).
- Correctness and accessibility items are never "Could".
- Re-rank whenever a decision or QA finding changes value or effort; note why in the Log.

## Suggested slice order (proposal pending Dr. Lee approval)

1. Engine + rules spec + basic strategy JSON (no UI) → verified by Vera's statistical check.
2. Play screen with ApiShoe/LocalShoe, minimal glass UI.
3. Strategy Lab: run + compare two strategies.
4. Coach mode, Hi-Lo display, micro-interaction polish.
5. Optional: saved results (Netlify Blobs).

Handoff: top of backlog → Ace for planning.
