---
name: accessibility-ux
description: Designs accessible Blackjack21 flows to WCAG 2.2 AA including keyboard-only play, focus order, screen-reader announcements for dealt cards, totals and results, reduced motion and reduced transparency, and color-independent meaning. Use when designing or reviewing any flow for accessibility, writing ARIA live-region copy, defining keyboard shortcuts, or checking that the glass style stays usable.
---

# Accessibility UX (Juni)

Visual contrast on glass is Lumen's (visual-accessibility); automated and manual testing is Vera's (accessibility-testing). Juni owns **flows, announcements and interaction design**.

## Keyboard
- Full game playable without a mouse. Tab order: bet controls → Deal → action bar → coach → top bar.
- Shortcuts: H Hit, S Stand, D Double, P Split, R Surrender, N/Space Deal next hand, ? shortcut list. Shortcuts never fire while typing in an input.
- Focus is moved deliberately: after Deal, focus goes to the action bar; after settle, to Deal.
- Visible focus ring on every interactive element (Lumen styles it; never removed).

## Screen-reader announcements (polite live region)
| Event | Announcement |
|---|---|
| Deal complete | "You have 10 of hearts and 6 of spades, hard 16. Dealer shows 9." |
| Hit | "You drew 5 of clubs. Hard 21." |
| Dealer turn done | "Dealer has 19." |
| Result | "You win 10. Bankroll 1,020." |
| Coach hint | "Coach: best move is Hit." |
| Simulation | progress every 25%: "Simulation 50% complete." then the verdict sentence |
Cards are announced by value and suit words, never by image filename or code like "0H".

## Motion, transparency, color
- `prefers-reduced-motion` and an in-app override (see motion-ux-principles).
- `prefers-reduced-transparency` and `prefers-contrast: more` → solid panels instead of glass.
- Never color alone: win/loss/push also have text and icon; charts use labels/patterns, not only color.

## Other WCAG 2.2 points to design for
- Target size (2.5.8), Focus not obscured (2.4.11) — glass sheets and toasts must not cover the focused element.
- Dragging movements (2.5.7): any drag (chips) has a tap alternative.
- Timeouts: none in gameplay.

## Checklist
```
- [ ] Keyboard path for every flow
- [ ] Announcement copy for every game event
- [ ] Reduced motion / transparency variants specified
- [ ] No color-only meaning
```
Handoff: Lumen (visual a11y), Nova (ARIA implementation), Vera (accessibility-testing).
