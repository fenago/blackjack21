---
name: motion-visual-design
description: Turns Juni's micro-interaction behavior specs into precise visual motion specs for Blackjack21 (what moves, from where to where, distance, rotation, scale, opacity, depth, springs, easing and duration tokens, and the reduced-motion visual), written to docs/ui/motion-specs.md. Use when specifying card deal and flip visuals, chip travel, button press, glass sheet transitions, celebrations, count-ups or chart draw-in animations.
---

# Motion visual design (Lumen)

Input: `docs/ux/micro-interactions.md` (behavior). Output: `docs/ui/motion-specs.md` (visuals). Timing values must be names from motion-ux-principles — never raw numbers.

## Spec template
```markdown
### MI-01 Card deal — visual
| Property | From | To | Token |
|---|---|---|---|
| position | shoe (top-right of table) | hand slot n | duration.deal, ease.enter |
| rotate | -8deg | 0deg (±1.5deg random settle) | same |
| scale | 0.92 | 1 | same |
| shadow | sm | md on landing | duration.fast |
Stagger: stagger.deal. Layering: card above glass, below toasts (z cards).
Reduced motion: opacity 0 → 1, duration.fast, in place.
Notes: animate transform/opacity only; card face swaps at 50% of flip.
```

## House style
- Cards: physical — slide, slight rotation settle, shadow grows on landing. Flip: rotateY 0 → 180deg with `backface-visibility: hidden`, perspective ~800px.
- Chips: spring.bouncy travel, small overshoot, stack with 2px vertical offset per chip.
- Glass sheets: rise 24px + fade, spring.gentle; exit faster (ease.exit).
- Buttons: press scale 0.96, duration.instant; hover brighten (no scale on desktop hover).
- Celebrations: gold shimmer sweep across the result banner + ≤ 40 particles, ≤ duration.celebrate; none under reduced motion.
- Numbers: count-up with tabular figures so width doesn't jitter.
- Charts: lines draw in left → right over duration.slow; bars grow from baseline with stagger.list.

## Review loop
Record a screen capture (or Playwright trace) of each spec → compare to the table → fix mismatched tokens → repeat.

Handoff: Nova (Motion implementation), Vera (motion-and-interaction QA).
