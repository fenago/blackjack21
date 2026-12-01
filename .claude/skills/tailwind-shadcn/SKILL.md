---
name: tailwind-shadcn
description: Sets up and uses Tailwind CSS and shadcn/ui in the Blackjack21 Vite app, maps Lumen's design tokens to CSS variables and Tailwind theme values, and themes shadcn components for the glass look in light and dark mode. Use when initializing styling, adding a shadcn component, editing src/index.css or components.json, or styling any element.
---

# Tailwind + shadcn/ui (Nova)

## Setup (verify commands against the current docs at ui.shadcn.com/docs/installation/vite and tailwindcss.com before running - CLIs change)
1. Vite React TS app already exists at repo root.
2. Add Tailwind via its Vite plugin and import it in `src/index.css`.
3. Configure the `@/*` alias in `tsconfig.json`, `tsconfig.app.json` and `vite.config.ts`.
4. `npx shadcn@latest init` -> creates `components.json`; components go to `src/components/ui/`.
5. Add components on demand: `npx shadcn@latest add button card dialog slider tabs tooltip sonner`.

## Tokens
- Lumen's `docs/ui/tokens.md` is the source. Express tokens as CSS variables in `src/index.css` (`:root` = light, `.dark` = dark; dark is default via `class="dark"` on `html`).
- Map them into Tailwind theme values so classes like `bg-glass`, `border-glass-edge`, `text-fg-muted` exist. Never hard-code hex values in components.
- shadcn components read `--background`, `--foreground`, `--primary`, `--card`, `--border`, `--ring`, etc. Set these from our tokens so shadcn + 21st.dev components inherit the theme.

## Rules
- Use `cn()` (from `@/lib/utils`) to merge classes.
- Variants via `class-variance-authority` the way shadcn does; don't fork shadcn files unless needed, and note forks in the component manifest.
- Respect `prefers-reduced-transparency`: provide solid fallbacks for glass tokens (see glassmorphism-implementation).

## Check
```
- [ ] No raw hex/rgb in components (grep for '#' and 'rgb(' in src/components, src/ui)
- [ ] Light and dark both render correctly
- [ ] Focus ring visible on every interactive shadcn component
```
