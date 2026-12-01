---
name: performance-aware-design
description: Keeps Blackjack21's glass and animated visuals fast on phones by budgeting blur layers, animated backgrounds, WebGL effects, particles and image sizes, defining a lighter low-power look, and specifying lazy-loading and pause rules. Use when adding backgrounds, blur, particles, shaders or heavy React Bits or 21st.dev components, when the UI stutters or drains battery, or when setting visual performance budgets.
---

# Performance-aware design (Lumen)

## Budgets (verified by Vera on a mid-range phone)
| Item | Budget |
|---|---|
| Frame rate during deal/flip/chips | 60 fps target, never below 45 |
| Simultaneous `backdrop-filter` elements on screen | ≤ 4 (≤ 2 stacked) |
| Max blur radius | 32px (glass-3 only) |
| Animated background | 1, lazy-loaded, ≤ 30 fps internal update OK, paused when tab hidden and during the Lab run |
| Particles (celebration) | ≤ 40, ≤ duration.celebrate |
| Visual-effects JS (backgrounds/shaders) | loaded after first interaction or idle; not in the initial bundle |
| Card images | SVG from the API, or PNG with explicit width/height to avoid layout shift |

## Low-power / fallback look
Trigger when any: `prefers-reduced-motion`, `navigator.hardwareConcurrency <= 4`, Save-Data header/`navigator.connection.saveData`, or measured frame drops (Nova can detect via requestAnimationFrame timing).
Then: static felt gradient instead of animated background, glass blur reduced one level, no particles.

## Design rules
- Prefer CSS gradients over images for the table.
- Animate transform/opacity only; never animate blur radius or large box-shadows.
- Avoid placing glass over video or a constantly changing WebGL canvas when possible; if unavoidable, use glass-3 with scrim (blur re-computation each frame is expensive).
- WebGL/three.js components only as the single background and only if they degrade gracefully.

## Checklist
```
- [ ] Budget table filled for each new visual effect
- [ ] Low-power look specified
- [ ] Heavy deps flagged to Kai (bundle) and Nova (lazy-load)
```
Handoff: Kai, Nova, Vera (performance-testing).
