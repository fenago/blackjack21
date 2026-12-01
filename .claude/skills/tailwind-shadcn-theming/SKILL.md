---
name: tailwind-shadcn-theming
description: Themes shadcn/ui and copied-in 21st.dev and React Bits components to Blackjack21's tokens and glass system, by aliasing shadcn CSS variables to our tokens, replacing hard-coded colors, and adding glass variants with class-variance-authority. Use when installing or restyling a shadcn, 21st.dev or React Bits component, when a component ignores the theme or dark mode, or when setting up components.json.
---

# Tailwind + shadcn theming (Lumen; Nova implements)

## shadcn variable aliases (src/index.css, both themes)
```css
:root {
  --background: var(--bg);           --foreground: var(--text-primary);
  --card: var(--surface-solid);      --card-foreground: var(--text-primary);
  --popover: var(--surface-solid);   --popover-foreground: var(--text-primary);
  --primary: var(--accent);          --primary-foreground: var(--accent-contrast);
  --muted-foreground: var(--text-secondary);
  --destructive: var(--danger);      --border: var(--glass-border);
  --input: var(--glass-border);      --ring: var(--focus-ring);
  --radius: 12px;
}
```
Check which variable names the installed shadcn version uses (look at the generated CSS after `npx shadcn@latest init`) and alias those exactly.

## Glass variants via cva
```ts
// src/components/ui/button.tsx (variant added)
variants: { variant: {
  default: 'bg-primary text-primary-foreground',
  glass: 'glass glass-1 text-foreground hover:brightness-110',
  ghost: 'hover:bg-white/5',
}}
```
Give Card, Sheet, Dialog, Tooltip, Toast (sonner) a `glass` variant using `.glass` / `.glass-3`.

## Theming a third-party component (21st.dev / React Bits)
```
- [ ] Copy into src/components/21st/<name>/ or src/components/reactbits/<name>/
- [ ] Replace hard-coded hex/rgb and Tailwind palette classes (bg-zinc-900, text-white) with tokens
- [ ] Replace ad-hoc durations/easings with motion tokens
- [ ] Add reduced-motion handling if missing (useReducedMotion from Motion, or the CSS media query)
- [ ] Confirm dark + light themes
- [ ] Record overrides in docs/ui/component-manifest.md
```
Dark mode: we switch with `data-theme` on `html` (default dark). If a component uses Tailwind's `dark:` variant, configure Tailwind's dark variant to follow `[data-theme="dark"]` rather than the OS-only media query.

Handoff: Nova.
