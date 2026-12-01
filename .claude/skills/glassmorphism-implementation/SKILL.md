---
name: glassmorphism-implementation
description: Implements Lumen's Apple-inspired glass surfaces in CSS and Tailwind - backdrop-filter blur and saturation, translucent fills, edge highlights, layered elevation, solid fallbacks for unsupported browsers and prefers-reduced-transparency, and contrast-safe text. Use when building panels, toolbars, modals, chips or any glass surface in Blackjack21.
---

# Glassmorphism Implementation (Nova)

Values come from Lumen's tokens (`docs/ui/tokens.md`); the recipe below shows structure, not final numbers.

## Base recipe
```css
.glass {
  background: var(--glass-fill);                 /* e.g. white at low alpha (dark theme) */
  border: 1px solid var(--glass-edge);           /* thin light edge */
  box-shadow: var(--glass-shadow), inset 0 1px 0 var(--glass-highlight);
  border-radius: var(--radius-lg);
  -webkit-backdrop-filter: blur(var(--glass-blur)) saturate(var(--glass-saturate));
  backdrop-filter: blur(var(--glass-blur)) saturate(var(--glass-saturate));
}
@supports not ((backdrop-filter: blur(1px)) or (-webkit-backdrop-filter: blur(1px))) {
  .glass { background: var(--glass-fallback); }  /* solid, opaque enough for AA text */
}
@media (prefers-reduced-transparency: reduce) {
  .glass { background: var(--glass-fallback); backdrop-filter: none; -webkit-backdrop-filter: none; }
}
html[data-effects="reduced"] .glass { backdrop-filter: none; -webkit-backdrop-filter: none; background: var(--glass-fallback); }
```
Expose as a Tailwind utility/component class and as levels: `glass-1` (subtle), `glass-2` (panels), `glass-3` (modals).

## Rules
- Cards are **not** glass. Cards sit on glass "card wells".
- Glass needs something behind it: the table background must have color/texture or the effect disappears.
- Text on glass must pass WCAG AA (4.5:1) against the **worst-case** backdrop. Add a slightly stronger fill behind body text if needed.
- Never animate `backdrop-filter`; animate transform/opacity of the glass element instead.
- Max ~3 overlapping blurred layers on screen (performance-architecture).

## Verify
```
- [ ] Chrome, Safari (needs -webkit- prefix), Firefox render correctly
- [ ] Fallback works with backdrop-filter disabled
- [ ] Contrast checked in light and dark over the busiest background area
```
