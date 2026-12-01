---
name: motion-and-interaction-qa
description: Verifies Blackjack21's micro-interactions (card deal and flip, chip bets, win, bust and blackjack moments, coach hints, simulation progress, results reveal) against Juni's interaction specs and Lumen's motion specs, checking triggers, feedback, timing, that input is never blocked, frame rate, and reduced-motion alternatives. Use when reviewing animations or micro-interactions, after motion changes in src/ui, or when something feels laggy, janky or distracting.
---

# Motion and interaction QA

Owner: Vera (qa-verification). Sources of truth: micro-interaction specs (Juni) in `docs/ux/` and `docs/ui/motion-specs.md` (Lumen). Implementation: Nova. Report format: `.claude/skills/e2e-testing/qa-report-template.md`.

## What to check for each micro-interaction in the spec

| Check | Pass condition |
|---|---|
| Trigger | fires on the specified event only (not on load, not twice) |
| Feedback | the specified visual/text change happens; meaning is clear without sound |
| Timing | duration within ±20% of spec (or spec's own tolerance); stagger order as specified |
| Non-blocking | user can take the next valid action within 100 ms of it becoming valid; celebrations never delay the next round |
| Interrupt | rapid input (double-click Hit, click during deal) never double-acts or desyncs state |
| Reduced motion | with `reducedMotion: "reduce"`: no large translations, flips or parallax; replaced by fade or instant change per spec; same information conveyed |
| Frame rate | ≥ 55 fps average, no frame > 50 ms during the animation on desktop-chromium; mid-range mobile profile reviewed |

## Techniques

Timing (WAAPI and CSS animations; Motion uses WAAPI for many but not all animations):
```ts
const durations = await page.locator('[data-testid="card"]').first()
  .evaluate((el) => el.getAnimations({ subtree: true }).map((a) => a.effect?.getTiming().duration));
```
If `getAnimations()` returns nothing (JS-driven springs), ask Nova for `data-motion-state="entering|idle"` attributes and measure the time between state changes. Or review a Playwright video (`video: "on"` for this suite) frame by frame.

Frame rate during an animation:
```ts
const frames = await page.evaluate(() => new Promise<number[]>((resolve) => {
  const t: number[] = []; const start = performance.now();
  const tick = (now: number) => { t.push(now); now - start < 1500 ? requestAnimationFrame(tick) : resolve(t); };
  requestAnimationFrame(tick);
}));
// trigger the animation just before; compute fps = frames.length / 1.5 and max gap between frames
```

Reduced motion: `test.use({ reducedMotion: "reduce" })` for a duplicate run of the motion suite.

Interrupts: `await hit.dblclick()` → exactly one card added. Click Hit during the deal animation → either queued correctly or ignored per spec, never a corrupted hand.

## Review checklist (human-eye pass with recorded video)

```
Motion QA Progress:
- [ ] Every micro-interaction in Juni's backlog has a test or a recorded review
- [ ] Timing within tolerance
- [ ] Non-blocking + interrupt-safe
- [ ] Reduced-motion variant verified for each
- [ ] fps budget met on desktop; mobile reviewed
- [ ] Nothing loops forever or distracts while the user is reading results
- [ ] Mismatch → Nova (implementation) or Lumen/Juni (spec unclear) → re-run
```

## Handoff
Results (with video links for failures) → QA report "Motion" rows → Ace.
