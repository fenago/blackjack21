---
name: frontend-architecture
description: Defines the React front-end structure for Blackjack21 - routing, state management, the round reducer pattern, hooks that wrap the engine and worker, and how shadcn/ui, 21st.dev and React Bits components are owned as source code. Use when structuring screens, choosing where state lives, adding a route, or deciding how third-party components enter the codebase.
---

# Frontend Architecture (Kai)

## Decisions
- **Routing:** three routes - `/` (Play), `/lab` (Strategy Lab), `/settings`. Lazy-load `/lab` (charts and worker client).
- **State:**
  - Round state = `useReducer` over the pure engine reducer (`src/engine`). The UI never computes blackjack rules itself.
  - Cross-screen state (rules, theme, coach on/off, reduced-effects) = one small context or a tiny store; persist preferences to `localStorage` with try/catch.
  - Server-ish state (API shoe) wrapped in a hook: `useShoe()` returns a `ShoeProvider`.
  - Simulation = `useSimulation()` hook owning the worker (see skill `web-worker-integration`).
- **Animation timing vs. logic:** the engine resolves instantly; the UI plays an animation queue derived from engine events. Input is never blocked by animations (Juni's rule).
- **Components we own:** shadcn/ui in `src/components/ui/`, 21st.dev in `src/components/21st/`, React Bits in `src/components/reactbits/`. All are source code in the repo, themed with Lumen's tokens. Record each in `docs/ui/component-manifest.md`.
- **Path alias:** `@/` -> `src/`.

## Layering
```
screens (src/ui/screens)  -> compose app components, call hooks
hooks   (src/ui/hooks)    -> useRound, useShoe, useSimulation, usePrefs
app components            -> table, hand, chip rack, results panel
primitives                -> shadcn / 21st / reactbits (no game logic inside)
```

## Checklist for a new screen or feature
```
- [ ] Logic lives in engine/sim, UI only renders + dispatches
- [ ] Data shapes come from interface-contracts
- [ ] Route lazy-loaded if it pulls heavy deps
- [ ] Loading, empty, error states from Juni's state inventory
- [ ] Reduced motion / reduced transparency paths exist
```

Handoff: structure -> Nova; record notable choices as ADRs.
