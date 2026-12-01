---
name: information-architecture
description: Defines the Blackjack21 information architecture (screen inventory, navigation model, hierarchy, naming and labels) and writes docs/ux/ia.md. Use when deciding what screens exist, where a feature or setting lives, how users move between Play and the Strategy Lab, or when naming labels, tabs, menus and routes.
---

# Information architecture (Juni)

Output: `docs/ux/ia.md`. Keep the PoC shallow: two primary destinations, nothing more than 2 levels deep.

## Baseline sitemap
```
/            → Play (default landing; one tap to first hand)
  ├─ Coach toggle (inline, not a page)
  ├─ Table rules sheet (glass sheet: decks, H17/S17, payout) — read-only in Play v1
  └─ Hand history drawer (last 20 hands)
/lab         → Strategy Lab
  ├─ Setup (rules + strategies to compare + hands + seed)
  ├─ Run (progress)
  └─ Results (verdict → charts → details)
/about       → What this is, educational disclaimer, credits/licenses
```
Routes are lowercase, nouns, no nesting beyond `/lab`. Settings that affect both screens (theme, sound, reduced motion override) live in one Settings sheet reachable from the top bar.

## Navigation rules
- Persistent top bar: logo · Play · Lab · Settings. On phone: bottom tab bar with Play / Lab.
- Lab results are shareable via URL params (rules + strategies + seed) — confirm feasibility with Kai.
- Never hide the core action: Deal (Play) and Run (Lab) are always visible without scrolling.

## Labelling
| Use | Avoid |
|---|---|
| Strategy Lab | Simulator, Sandbox |
| Expected value (EV) per hand | Edge, ROI (unless explained) |
| Dealer hits soft 17 | H17 (show the code only as a secondary hint) |
| Coach | Assistant, AI |
Write labels in plain English first; jargon appears as a secondary chip or tooltip.

## Checklist
```
- [ ] Screen inventory with purpose and primary action per screen
- [ ] Sitemap and route list agreed with Kai
- [ ] Label glossary (plain term → technical term)
- [ ] Each persona's top job reachable in ≤ 2 taps from landing
```
Handoff: Kai (routes), Lumen (layout), Nova (navigation build).
