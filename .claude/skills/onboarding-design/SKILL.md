---
name: onboarding-design
description: Designs Blackjack21's first-run experience, learn-while-playing coach mode, contextual tooltips and the Strategy Lab presets so a new user plays a first hand in under 10 seconds and reaches a first strategy comparison without reading instructions. Use when designing onboarding, first-time user experience, tutorials, coach mode, tooltips, empty-state guidance, or the educational disclaimer.
---

# Onboarding design (Juni)

Output: a section in `docs/ux/flows/onboarding.md` plus copy in `docs/ux/states.md`.

## Principles
- **Play first, explain later.** No sign-up, no modal tour. Landing = table with a pulsing Deal button and a default bet.
- **Teach in context:** the coach explains a move at the moment it matters, not before.
- **Progressive disclosure:** soft totals, doubling, splitting tooltips appear the first time each situation occurs, then never again (remember in localStorage, wrapped in try/catch).
- **Disclaimer without a wall:** one-line footer "Educational simulator — no real money" + full text on /about. No blocking consent dialog.

## First-run sequence
1. Table visible, bet preset, Deal highlighted (one gentle pulse, not looping).
2. First hand: tooltip on the hand total ("A+6 = soft 17 — the Ace can count as 1 or 11").
3. After hand 3: one dismissible chip — "Want a coach? It shows the best move." (toggle).
4. After hand 10 or on visiting /lab: Lab preset card "Compare Basic Strategy vs Hi-Lo (100k hands) → Run".

## Coach mode
- Modes: Off · Hint after mistakes (default when on) · Show best move before I act.
- Hint copy pattern: "**Best move: Double.** 11 vs dealer 6 is one of the strongest doubles." + "Why?" link to the strategy chart cell.
- Track coach accuracy for the session ("You matched basic strategy on 18 of 20 decisions").

## Checklist
```
- [ ] Time to first hand < 10 s with no reading
- [ ] Every tooltip is dismissible and shown once
- [ ] Coach copy reviewed by Vance for correctness
- [ ] Lab has at least one one-click preset
```
Handoff: Vance (coach correctness), Lumen (tooltip visuals), Nova (persistence).
