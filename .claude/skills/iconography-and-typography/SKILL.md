---
name: iconography-and-typography
description: Defines Blackjack21's typography (system font stack, type scale, weights, tabular figures for totals and money, number and percent formatting) and iconography (one consistent line-icon set, sizes, stroke, suit symbols and labels). Use when choosing fonts, sizes or weights, formatting numbers, EV percentages or currency-like units, choosing or styling icons, or fixing jittering numbers.
---

# Iconography and typography (Lumen)

## Fonts
System stack only (fast, native, Apple-like on Apple devices):
```css
font-family: ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif;
font-feature-settings: "tnum" on, "lnum" on; /* on numeric elements: totals, bankroll, EV, counters */
```
Never bundle Apple's SF Pro font files (licensing); the system stack shows it where the OS provides it.

## Type scale (rem, 16 px base)
| Token | Size / line | Weight | Use |
|---|---|---|---|
| display | 3.0 / 1.1 | 600 | Lab verdict number |
| title-1 | 2.0 / 1.2 | 600 | Screen titles |
| title-2 | 1.5 / 1.25 | 600 | Panel titles |
| headline | 1.125 / 1.35 | 600 | Hand totals, button labels |
| body | 1.0 / 1.5 | 400 | Text |
| callout | 0.875 / 1.4 | 500 | Chips, captions, tooltips |
| footnote | 0.75 / 1.4 | 400 | Disclaimers, axis ticks (min 12px) |

## Number formatting
- EV: always signed, 2 decimals: `+0.42%`, `−0.50%` (true minus sign U+2212).
- Units, not currency: "units" or a plain number for bankroll; no "$" (educational, no real money).
- Thousands separators via `Intl.NumberFormat`.
- Hands: "1,000,000 hands"; abbreviate only in chips ("1M").

## Icons
- One line-icon set (lucide-react, which ships with shadcn/ui setups — confirm with Kai). 1.5–2 px stroke, 20 px default, 24 px in the action bar.
- Every icon-only button has an accessible label and a tooltip.
- Card suits come from the API card images; in text, use ♠ ♥ ♦ ♣ glyphs plus words for screen readers.
- No Apple SF Symbols or other proprietary icon assets.
