---
name: scope-definition
description: Writes and maintains the Blackjack21 one-page proof-of-concept brief (docs/product/brief.md) - problem, users, goals, in scope, out of scope, assumptions and risks - and guards against scope creep. Use when Morgan (product-owner) starts the POC, when a new feature request arrives, or when anyone asks whether something is in scope.
---

# Scope definition

The POC exists so Dr. Lee can **experiment with blackjack techniques**. Anything that doesn't serve that, or the two screens below, is out of scope by default.

## Brief template: docs/product/brief.md (one page)

```markdown
# Blackjack21 POC brief
_Status: draft | approved by Dr. Lee on <date>_

**Problem:** <why this exists, 2 sentences>
**Primary user:** <persona link>
**Goal:** <one measurable outcome>

## In scope
- …
## Out of scope (for the POC)
- …
## Success metrics
- <link to success-metrics section>
## Assumptions
- …
## Risks and mitigations
| Risk | Mitigation |
|---|---|
## Open questions → docs/decisions-needed.md
```

## Proposed starter scope (proposal pending Dr. Lee approval)

**In scope**
- **Play screen:** single player vs dealer, default rule set (6 decks, S17, DAS, double any two, no surrender, 3:2, peek, split to 4, no resplit aces, 75% penetration), dealt from the Deck of Cards API (ApiShoe) with LocalShoe fallback; hit/stand/double/split; bankroll in play chips; optional strategy coach; Hi-Lo running/true count display (toggle).
- **Strategy Lab:** choose 2+ strategies (basic strategy, Hi-Lo with bet spread, flat vs Martingale/Paroli betting), rule options, hands (up to 1M), seed; run in a Web Worker with LocalShoe; compare EV/hand, house edge, SD, 95% CI, bankroll curve, risk of ruin.
- Glass UI (light + dark), mobile-friendly, accessible, reduced-motion support.
- Netlify hosting with Deploy Previews. "Educational simulator, no real money" disclaimer.

**Out of scope**
- Real money, accounts/logins, multiplayer, side bets, insurance strategy beyond the count rule, saving results server-side (Netlify Blobs is a "later" item), native apps, sound by default.

## Scope-creep check for any new request

1. Does it help Dr. Lee experiment with techniques or use the two screens? If no → backlog "Later".
2. Does it change the brief? If yes → decision for Dr. Lee (decision-escalation).
3. Can it be done by extending an existing story? Prefer that over new stories.

Handoff: approved brief → Ace (planning), Juni (journeys), Vance (rules), Kai (architecture).
