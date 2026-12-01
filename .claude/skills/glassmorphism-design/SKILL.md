---
name: glassmorphism-design
description: Provides Blackjack21's Apple-inspired glass material system with three glass levels as ready CSS and Tailwind recipes (blur, saturation, tint, edge highlight, shadow), @supports fallbacks for browsers without backdrop-filter, and reduced-transparency and high-contrast fallbacks, plus rules for when not to use glass. Use when styling panels, sheets, toasts, action bars, tooltips or any translucent surface, or when glass looks muddy, unreadable or slow.
---

# Glassmorphism design (Lumen)

Values reference tokens from design-tokens (`--glass-*`). Cards are **never** glass; text never sits on unscrimmed glass over a busy background.

## Glass levels
| Level | Use | Dark theme | Light theme |
|---|---|---|---|
| glass-1 (thin) | chips, small badges, card wells | bg white 6%, blur 12px, saturate 140% | bg white 45%, blur 12px, saturate 140% |
| glass-2 (regular) | action bar, panels, Lab cards | bg white 10%, blur 20px, saturate 160% | bg white 60%, blur 20px, saturate 160% |
| glass-3 (thick) | sheets, modals, toasts | bg white 16% over a 30% navy scrim, blur 32px, saturate 180% | bg white 75%, blur 32px, saturate 180% |
All levels: 1px border (dark: white 18%; light: black 8%), inset top highlight, soft shadow, radius from tokens.

## CSS recipe (src/ui/glass.css)
```css
.glass { --g-bg: var(--glass-2-bg); --g-blur: var(--glass-2-blur); --g-sat: var(--glass-2-sat);
  background: var(--g-bg-fallback, var(--surface-solid));      /* fallback first */
  border: 1px solid var(--glass-border);
  border-radius: var(--radius-lg);
  box-shadow: inset 0 1px 0 var(--glass-highlight), var(--shadow-glass);
}
@supports ((backdrop-filter: blur(1px)) or (-webkit-backdrop-filter: blur(1px))) {
  .glass { background: var(--g-bg);
    -webkit-backdrop-filter: blur(var(--g-blur)) saturate(var(--g-sat));
            backdrop-filter: blur(var(--g-blur)) saturate(var(--g-sat)); }
}
.glass-1 { --g-bg: var(--glass-1-bg); --g-blur: var(--glass-1-blur); --g-sat: var(--glass-1-sat); }
.glass-3 { --g-bg: var(--glass-3-bg); --g-blur: var(--glass-3-blur); --g-sat: var(--glass-3-sat); }

@media (prefers-reduced-transparency: reduce), (prefers-contrast: more) {
  .glass, .glass-1, .glass-3 { background: var(--surface-solid);
    -webkit-backdrop-filter: none; backdrop-filter: none; border-color: var(--border-strong); }
}
html[data-transparency="reduced"] .glass { background: var(--surface-solid); backdrop-filter: none; }
```

## Tailwind usage
Prefer the `.glass*` classes (one source of truth). For one-offs: `bg-white/10 backdrop-blur-xl backdrop-saturate-150 border border-white/20 shadow-[inset_0_1px_0_rgba(255,255,255,.25)]` — then promote to a class if used twice.

## Rules
- Max **2 stacked glass layers** on screen at once (performance and legibility).
- Glass needs something to blur: the felt/gradient background provides it. Flat backgrounds make glass look grey — add a subtle gradient.
- Text on glass: body text uses `--text-primary`, minimum 4.5:1 against the *worst-case* background behind the panel; if it fails, increase tint or add the scrim (see visual-accessibility).
- Don't animate `backdrop-filter` values; animate opacity/transform of the panel instead.
- Apple's translucent materials are inspiration only — no Apple logos, icons, or trademarked names in the UI.

## Check loop
Screenshot each glass component on the darkest and the busiest background in both themes → measure text contrast → adjust tint/scrim → repeat until ≥ 4.5:1.

Handoff: Nova (src/ui/glass.css), Vera (visual-regression).
