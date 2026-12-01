---
name: design-tokens
description: Defines and maintains Blackjack21's design tokens (color, glass levels, typography, spacing, radius, shadow, elevation, motion, z-index) for dark casino-night and light themes, and maps them to CSS variables and the Tailwind/shadcn theme. Use when adding or changing colors, spacing, fonts, radii, shadows or theme values, setting up the Tailwind theme, or when a value is hard-coded instead of tokenized.
---

# Design tokens (Lumen)

Spec: `docs/ui/tokens.md`. Code: CSS variables in `src/index.css` (`:root` = dark default, `[data-theme="light"]` overrides), consumed by Tailwind and shadcn/ui. **No hard-coded colors or sizes in components.**

## Color tokens
| Token | Dark (default) | Light | Use |
|---|---|---|---|
| --bg | #070B14 | #EEF2F7 | page background |
| --felt-from / --felt-to | #0F3D30 / #06140F | #2E7D63 / #1B5444 | table gradient |
| --surface-solid | #121A2A | #FFFFFF | glass fallback, solid panels |
| --text-primary | #F5F7FA | #0B1220 | body text |
| --text-secondary | #F5F7FA at 72% | #0B1220 at 68% | supporting text (check contrast) |
| --accent | #E8C46A | #A87A12 | primary action, highlights (gold) |
| --accent-contrast | #1A1406 | #FFFFFF | text on accent |
| --success | #4ADE80 | #15803D | win |
| --danger | #F87171 | #B91C1C | destructive only |
| --info | #60A5FA | #1D4ED8 | coach, links |
| --border-strong | white 35% | black 25% | reduced-transparency borders |
| --focus-ring | #7DD3FC | #0369A1 | focus outline (2px + 2px offset) |

## Glass tokens
| Token | Dark | Light |
|---|---|---|
| --glass-1-bg / -blur / -sat | rgb(255 255 255 / .06) / 12px / 140% | rgb(255 255 255 / .45) / 12px / 140% |
| --glass-2-bg / -blur / -sat | rgb(255 255 255 / .10) / 20px / 160% | rgb(255 255 255 / .60) / 20px / 160% |
| --glass-3-bg / -blur / -sat | rgb(255 255 255 / .16) / 32px / 180% | rgb(255 255 255 / .75) / 32px / 180% |
| --glass-border | rgb(255 255 255 / .18) | rgb(0 0 0 / .08) |
| --glass-highlight | rgb(255 255 255 / .25) | rgb(255 255 255 / .8) |
| --shadow-glass | 0 8px 32px rgb(0 0 0 / .35) | 0 8px 24px rgb(15 23 42 / .12) |

## Scale tokens
- Spacing: 4-pt base → 4, 8, 12, 16, 24, 32, 48, 64.
- Radius: --radius-sm 8 · --radius-md 12 · --radius-lg 20 · --radius-xl 28 · --radius-pill 999.
- Type: see iconography-and-typography. Motion: mirror the table in motion-ux-principles exactly.
- z-index: base 0 · table 10 · cards 20 · controls 30 · toast 40 · sheet 50 · modal 60.

## Mapping to Tailwind and shadcn
Check the installed Tailwind major version in `package.json` first.
- **Tailwind v4 (CSS-first):** in `src/index.css`, expose tokens with `@theme inline { --color-accent: var(--accent); --radius-lg: 20px; ... }` so utilities like `bg-accent`, `rounded-lg` work.
- **Tailwind v3:** in `tailwind.config.ts` → `theme.extend.colors.accent = 'var(--accent)'` etc.
- **shadcn/ui** reads its own variables (`--background`, `--foreground`, `--primary`, `--card`, `--border`, `--ring`, `--radius` …): alias them to ours, e.g. `--primary: var(--accent); --ring: var(--focus-ring);` (see tailwind-shadcn-theming).

## Change workflow
```
- [ ] Update docs/ui/tokens.md first (with reason)
- [ ] Update src/index.css (both themes)
- [ ] Run contrast check (visual-accessibility) for changed colors
- [ ] Notify Nova; Vera re-runs visual regression
```
