---
name: reactbits-sourcing
description: Selects, installs and tunes React Bits components (free animated React text animations, animations, components, micro interactions and backgrounds) for Blackjack21, choosing the TypeScript plus Tailwind variant, installing via the shadcn registry or jsrepo, toning props down to fit the calm glass style, and recording license and overrides. Use when adding animated backgrounds, count-up numbers, text effects, card or button micro-interactions from reactbits.dev, or when Juni's shortlist names a React Bits candidate.
---

# React Bits sourcing (Lumen)

## Facts (re-verify on reactbits.dev if anything fails)
- Free animated React components in five categories: **Text Animations, Animations, Components, Micro, Backgrounds**.
- Each component has four flavors: JS or TS × CSS or Tailwind. **We use TS + Tailwind (`-TS-TW`).**
- License: **MIT + Commons Clause** — free for personal and commercial use; the Commons Clause forbids selling the software itself. Record it per component.
- React Bits Pro is paid. Don't use Pro items without Dr. Lee's approval.
- Some components pull extra dependencies (e.g. WebGL/three.js or GSAP for backgrounds). Check the install output.

## Install
Option A — shadcn registry. Add once to `components.json`:
```json
{ "registries": { "@react-bits": "https://reactbits.dev/r/{name}.json" } }
```
then:
```bash
npx shadcn@latest add @react-bits/SplitText-TS-TW
```
Option B — jsrepo:
```bash
npx jsrepo@latest add https://reactbits.dev/r/SplitText-TS-TW
```
Option C — copy from the component's Code tab (TS + Tailwind) by hand.
Put the result in `src/components/reactbits/<Component>/`.

## Fit-to-style rules
- **Backgrounds** (table atmosphere): slow speed, low contrast, colors from `--felt-*`/`--accent` at low opacity; lazy-load; pause when the tab is hidden; replace with a static gradient under reduced motion or on low-power devices (performance-aware-design).
- **Text animations**: only for the result verdict and headings, never for numbers the user must read quickly mid-hand.
- **Micro** components: map timing props to motion tokens.
- Always add a `prefers-reduced-motion` path if the component lacks one.

## Checklist
```
- [ ] Candidate checked in live demo with controls
- [ ] TS-TW variant installed; diff reviewed
- [ ] Props tuned to tokens; reduced-motion path present
- [ ] Bundle impact noted (heavy deps lazy-loaded)
- [ ] Manifest + license rows added (third-party-license-check)
```
Handoff: Nova (integration), Vera (performance + visual regression).
