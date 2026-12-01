---
name: reactbits-integration
description: Installs and tunes React Bits animated components (text effects, backgrounds, animations, interactive components) in Blackjack21 - choosing the TypeScript + Tailwind variant, installing via the shadcn CLI registry or copy-paste, placing files in src/components/reactbits, tuning props to Lumen's motion and color specs, and lazy-loading heavy WebGL backgrounds. Use when the component manifest lists a React Bits component or when adding animated text, backgrounds or effects.
---

# React Bits Integration (Nova)

React Bits ships each component in four variants (JS or TS, CSS or Tailwind). **Always use TS + Tailwind (`-TS-TW`).**

## Install (check reactbits.dev/get-started/installation for the current command)
Register the namespace once in `components.json`:
```json
{ "registries": { "@react-bits": "https://reactbits.dev/r/{name}.json" } }
```
Then:
```bash
npx shadcn@latest add @react-bits/<ComponentName>-TS-TW
```
Alternatives: jsrepo, or copy from the component's Code tab.

## Workflow
```
React Bits component:
- [ ] 1. Confirm manifest entry + license cleared (Lumen)
- [ ] 2. Install TS-TW variant; move to src/components/reactbits/<Name>.tsx
- [ ] 3. Note new deps (some use gsap, three, ogl, motion); prefer the lightest
- [ ] 4. Tune props to Lumen's spec (colors from tokens, speed, amplitude)
- [ ] 5. Lazy-load if it uses WebGL/canvas: React.lazy + Suspense with a static gradient fallback
- [ ] 6. Pause when off-screen or tab hidden; static version for reduced motion
- [ ] 7. Measure FPS on a throttled CPU; reduce or drop if under 60 fps
- [ ] 8. Header comment with source, license, modifications; update manifest
```

## Fit for Blackjack21
- Good: subtle animated background behind the table (low speed, low contrast), count-up numbers, text reveals for "Blackjack!" and results headlines.
- Avoid: effects behind text that hurt contrast, anything that animates while the user must read numbers.

Handoff: -> Vera (performance-testing, accessibility-testing).
