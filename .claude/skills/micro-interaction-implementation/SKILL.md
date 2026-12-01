---
name: micro-interaction-implementation
description: Builds Blackjack21 micro-interactions with Motion for React - spring presets, staggered card dealing, 3D card flips, chip press and stack, layout animations, count-up numbers, win and bust moments - each matching Juni's interaction spec and Lumen's motion spec, with useReducedMotion fallbacks and no blocked input. Use when animating anything in the UI or implementing an entry from docs/ux/micro-interactions.md or docs/ui/motion-specs.md.
---

# Micro-interaction Implementation (Nova)

Library: **Motion** (`npm i motion`, import from `motion/react`). Check motion.dev/docs/react for API details at use time. Specs: Juni's `docs/ux/micro-interactions.md` (behavior) + Lumen's `docs/ui/motion-specs.md` (visuals). Code patterns: [patterns.md](patterns.md).

## Global setup
- Wrap the app in `<MotionConfig reducedMotion="user">` so transform animations are disabled for users who prefer reduced motion.
- Shared presets in `src/ui/motion/presets.ts` (spring stiffness/damping and durations from Lumen's tokens). Never inline magic numbers.

## Rules
1. Animate `transform` and `opacity` only.
2. Never block input: the next action is available as soon as the engine allows it; animations can be skipped/fast-forwarded.
3. Every animation has a reduced-motion version (instant or a short opacity fade) - use `useReducedMotion()` where `MotionConfig` isn't enough (e.g. count-ups, 3D flips, React Bits effects).
4. Screen-reader announcement is separate from motion (aria-live region announces the dealt card/result regardless of animation).
5. Durations: 150-400 ms for UI feedback; dealing stagger ~80-150 ms per card; celebrations under ~1.2 s.

## Workflow per interaction
```
Interaction <id from micro-interactions.md>:
- [ ] Read trigger / rules / feedback / loops in Juni's spec
- [ ] Read visual motion spec from Lumen
- [ ] Implement with presets; add reduced-motion path
- [ ] Verify: matches timing, input never blocked, 60 fps (DevTools performance)
- [ ] Mark the spec row "implemented" and hand to Vera (motion-and-interaction-qa)
```
