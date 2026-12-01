---
name: performance-architecture
description: Sets Blackjack21 performance budgets and architecture - Web Worker simulations, bundle size limits, code-splitting of charts and WebGL or animation-heavy React Bits backgrounds, and limits on stacked backdrop blur. Use when planning anything heavy, adding a dependency or visual effect, or when simulations or animations feel slow.
---

# Performance Architecture (Kai)

## Budgets (QA checks these - see Vera's performance-testing)
| Metric | Budget |
|---|---|
| Initial JS (gzip) for Play route | 200 KB target |
| 100k-hand single-strategy simulation | under 10 s on a mid-range laptop |
| Animation frame rate during play | 60 fps, no long tasks over 50 ms during a deal |
| Lighthouse Performance (mobile, Deploy Preview) | 85 or higher |

## Rules
- Simulations run only in `src/sim/sim.worker.ts`. Post progress at most ~10 times per second, not per hand.
- Hot loop in the engine: no object allocation per card where avoidable, no `Array.prototype.sort` per hand, integer card ranks internally; convert to the `Card` shape only at the UI edge. LocalShoe can store ranks as a `Uint8Array`.
- Lazy-load: `/lab` route, the chart library, any WebGL/canvas React Bits background.
- Backdrop blur is expensive: at most ~3 blurred layers visible at once; no blur on elements that animate every frame; provide a reduced-effects mode.
- Animate only `transform` and `opacity`.
- Card images: let the browser cache them; preload the card back.

## When adding a dependency
```
- [ ] Check its size (e.g. bundlephobia or `vite build` report)
- [ ] Can it be lazy-loaded?
- [ ] Is there a lighter option already in the stack?
- [ ] Record if it changes a budget (decision-records)
```

Handoff: budgets -> Dex, Nova, Vera.
