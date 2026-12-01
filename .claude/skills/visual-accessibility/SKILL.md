---
name: visual-accessibility
description: Ensures Blackjack21's glass UI meets WCAG 2.2 AA visually, covering text and non-text contrast on translucent surfaces against worst-case backgrounds, focus indicators, color-blind-safe meaning, target sizes, reduced-transparency and high-contrast modes, and both themes. Use when choosing colors, checking contrast, styling focus rings, reviewing glass readability, or before handing designs to Nova or Vera.
---

# Visual accessibility (Lumen)

Flows and announcements are Juni's (accessibility-ux); automated testing is Vera's (accessibility-testing).

## Targets
| Item | Requirement |
|---|---|
| Body text | ≥ 4.5:1 |
| Large text (≥ 24px, or ≥ 18.66px bold) | ≥ 3:1 |
| UI component boundaries, icons, focus ring | ≥ 3:1 against adjacent colors |
| Focus indicator | 2px solid `--focus-ring` + 2px offset, never removed |
| Targets | ≥ 24×24 CSS px minimum (WCAG 2.2); ≥ 44×44 for primary actions |

## Contrast on glass (the hard part)
Contrast depends on what's *behind* the glass. Test against the worst case:
```
- [ ] Screenshot the panel over the brightest and the busiest region of the background (incl. animated background frames)
- [ ] Sample the effective background color behind the text
- [ ] Measure contrast (any WCAG contrast checker)
- [ ] If < target: raise glass tint, add scrim (--glass-3 + navy 30%), or move text to a solid area
- [ ] Re-measure; repeat until passing in BOTH themes
```

## Meaning without color
- Win/loss/push: text + icon + color. Active hand: outline + label "Playing hand 2 of 3".
- Charts: line style or direct labels in addition to color (data-viz-styling).
- Card suits remain identifiable via the card artwork symbols; red/black alone is never the only cue in our UI.

## Modes
- `prefers-reduced-transparency` / `prefers-contrast: more` → solid surfaces, stronger borders (glassmorphism-design fallback).
- `forced-colors: active` (Windows high contrast) → don't rely on background images for meaning; use system colors for borders and focus.

Handoff: Nova, Vera (axe + manual checks).
