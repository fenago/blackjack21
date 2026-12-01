---
name: usability-heuristics
description: Runs structured usability reviews of Blackjack21 designs or builds using Nielsen's 10 heuristics, cognitive-load checks, Fitts's law for tap targets and quick task walkthroughs, and logs prioritized findings with severity and owner. Use when reviewing a design, mockup, Deploy Preview or flow for usability, before a demo, or when something "feels off".
---

# Usability heuristics review (Juni)

Output: `docs/ux/reviews/YYYY-MM-DD-<scope>.md`.

## Review workflow
```
Review progress:
- [ ] 1. Define scope (screen/flow) and persona + task
- [ ] 2. Task walkthrough: perform the task, note every hesitation
- [ ] 3. Heuristic pass (table below)
- [ ] 4. Targets & load check
- [ ] 5. Log findings with severity, evidence (screenshot), owner, fix
- [ ] 6. Re-review fixed items
```

## Heuristics with Blackjack21 examples
| # | Heuristic | Check here |
|---|---|---|
| 1 | Visibility of system status | Hand totals, whose turn, shoe remaining, sim progress always visible |
| 2 | Match real world | Casino terms with plain-language hints; deal order like a real table |
| 3 | User control & freedom | Cancel simulation; skip celebrations; undo bet before Deal |
| 4 | Consistency & standards | Same action-bar order everywhere: Hit · Stand · Double · Split · Surrender |
| 5 | Error prevention | Disable invalid actions; confirm bankroll reset |
| 6 | Recognition over recall | Show soft/hard label, show dealer upcard in coach hints |
| 7 | Flexibility & efficiency | Keyboard shortcuts H/S/D/P/R; Lab presets |
| 8 | Aesthetic & minimalist | Glass panels don't compete with cards; ≤ 4 key numbers in results |
| 9 | Recover from errors | API fallback messages say what happened and what to do |
| 10 | Help & docs | Contextual "Why?" links to strategy chart cells |

## Targets and load
- Tap targets ≥ 44 × 44 px (WCAG 2.2 minimum is 24 × 24; we use 44 for primary actions); primary actions in the thumb zone on phones.
- Fitts's law: frequent actions (Hit/Stand) biggest and closest; destructive (reset) small and far.
- Max 1 primary button per view; ≤ 7 choices visible in any group.

## Severity
0 not a problem · 1 cosmetic · 2 minor · 3 major (fix before demo) · 4 blocker.

Handoff: owners named per finding (usually Lumen or Nova), Vera to verify fixes, Ace for status.
