---
name: frontend-performance
description: Keeps the Blackjack21 front end fast - 60 fps animations, minimal re-renders, route and component lazy loading, bundle budget tracking, image loading for card art, and pausing heavy React Bits backgrounds - and verifies with Lighthouse and DevTools. Use when adding dependencies or effects, when something feels slow, or before handing a feature to QA.
---

# Frontend Performance (Nova)

Budgets: skill `performance-architecture` (Kai). This skill is how to hit them.

## Techniques
- **Lazy load:** `const Lab = lazy(() => import('./screens/Lab'))`; charts and WebGL backgrounds behind `Suspense` with lightweight fallbacks.
- **Re-renders:** keep round state in one reducer; memoize hand/card components (`memo`) keyed on stable props; avoid passing new object literals every render to animated children.
- **Animation:** transform/opacity only; `will-change: transform` only during animation; no `backdrop-filter` on moving elements.
- **Images:** card PNG/SVG from the API are cached by the browser; set `width`/`height`, `decoding="async"`; preload the card back image.
- **Backgrounds:** pause React Bits/WebGL when `document.hidden` or off-screen (IntersectionObserver); lower frame rate or switch to static under reduced effects.
- **Worker:** progress throttled (web-worker-integration); never post per-hand.

## Measure
```bash
npx vite build            # check chunk sizes in the output
npx vite preview          # then Lighthouse (mobile) against the preview
```
Use the DevTools Performance panel with 4x CPU throttling while dealing and while a simulation runs: no long tasks over 50 ms on the main thread during a deal.

## Before handoff
```
- [ ] Play route initial JS within budget
- [ ] Lighthouse performance >= 85 (mobile)
- [ ] 60 fps during deal / flip / chip animations (throttled)
- [ ] Lab responsive during a 1M-hand run
```

Handoff: numbers -> Vera (performance-testing); budget breaches -> Kai.
