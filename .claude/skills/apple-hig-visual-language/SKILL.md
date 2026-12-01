---
name: apple-hig-visual-language
description: Translates Apple Human Interface Guidelines ideas (clarity, deference, depth, translucent materials, generous spacing, system typography, restrained motion) into Blackjack21's own visual language without copying Apple assets or trademarks. Use when making visual hierarchy, spacing, depth, layering or polish decisions, when asked to make it feel more Apple-like or premium, or when reviewing screens for visual quality.
---

# Apple-inspired visual language (Lumen)

Inspiration, not imitation. We adopt principles; we never use Apple logos, SF Symbols assets, product names, or pixel-copy Apple screens.

## Principles → Blackjack21 decisions
| Principle | Decision |
|---|---|
| **Clarity** | Cards and totals are the most legible things on screen; everything else recedes. One accent color (gold) for primary action/highlight. |
| **Deference** | Chrome (glass panels) defers to content (cards, numbers). Backgrounds are slow and dim. |
| **Depth** | Layers: background (felt/gradient) → glass-1 wells → solid cards → glass-2 controls → glass-3 sheets. Depth through blur and shadow, not heavy borders. |
| **Materials** | Translucency signals "this floats over the table". Solid surfaces signal "this is the thing" (cards). |
| **Consistency** | System font stack, 8-pt spacing grid, consistent radii (see design-tokens). |
| **Restraint in motion** | Physics-like springs, short durations (motion-ux-principles); no gratuitous bounce. |

## Layout heuristics
- Generous whitespace: content padding ≥ 16 px on phone, 24–32 px on desktop.
- Large, light-weight headings; numbers in tabular figures.
- Rounded continuous corners: radius scales with element size (chip 999, button 12, panel 20, sheet 28).
- Sheets rise from the bottom on phone; centered panels on desktop.
- Icons are simple line icons with consistent stroke (see iconography-and-typography).

## Polish checklist (run per screen)
```
- [ ] One clear focal point (cards/result) per screen state
- [ ] Only one accent color in use; no competing saturated colors
- [ ] Spacing all on the 4/8-pt scale
- [ ] ≤ 2 glass layers stacked
- [ ] Shadows soft and consistent direction (top light)
- [ ] Dark and light themes both reviewed
- [ ] No Apple trademarks or copied assets
```
Handoff: Nova (implementation), Juni (usability review of the result).
