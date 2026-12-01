---
name: 21st-dev-sourcing
description: Finds, evaluates, installs and adapts components from the 21st.dev marketplace (community React, Tailwind CSS and shadcn/ui components, templates and themes) for Blackjack21, including the shadcn CLI install from a 21st.dev registry URL, per-author license checks and manifest entries. Use when looking for a ready-made UI component, block or theme on 21st.dev, when Juni's shortlist names a 21st.dev candidate, or when installing one.
---

# 21st.dev sourcing (Lumen)

## What 21st.dev is
A marketplace of community-made React + Tailwind CSS + shadcn/ui components, templates and themes, each with a live preview. Components come from **many different authors**, so quality and license vary per component. The free tier limits how many components can be copied; a paid plan is Dr. Lee's decision.

## Install (verify on the component page at use time)
Each component page offers a code view and an install command. The documented pattern uses the shadcn CLI with a 21st.dev registry URL:
```bash
npx shadcn@latest add "https://21st.dev/r/<author>/<component>"
```
This writes the component files, adds dependencies and may extend the Tailwind theme and global styles. Always use the exact command shown on the page; review the diff (`git diff`) before keeping it, because it can change `src/index.css`, `tailwind` config and `package.json`.

## Evaluation (before installing)
```
- [ ] Live demo matches the UX spec behavior
- [ ] Author + license identified on the page or the author's repo (no license found = do not use; ask Dr. Lee)
- [ ] Dependencies acceptable (prefer Motion; flag GSAP/three.js/other heavy libs)
- [ ] Works with keyboard and has (or can get) reduced-motion handling
- [ ] Can be themed to tokens without a rewrite
```

## After installing
1. Move/keep files under `src/components/21st/<component>/`.
2. Theme it (tailwind-shadcn-theming); remove unused variants and demo code.
3. Add a row to `docs/ui/component-manifest.md` (template in third-party-license-check) and the license to `docs/ui/licenses.md`.
4. Hand to Nova for wiring; Vera adds it to visual regression.

Pitfall: the CLI can overwrite an existing shadcn component with the same name (e.g. `button`). Commit first, inspect the diff, and reject unexpected overwrites.
