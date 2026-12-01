---
name: motion-ux-principles
description: Defines Blackjack21's shared motion tokens (durations, easings, springs, staggers) and the purpose-first rules for when and how things move, including reduced-motion behavior. Use when choosing animation timing or easing, writing a micro-interaction or motion spec, reviewing animation feel, implementing animations with Motion, or checking prefers-reduced-motion handling. Juni, Lumen and Nova all use this token table.
---

# Motion UX principles (Juni; shared with Lumen and Nova)

This table is the **single source of truth** for timing. Lumen mirrors it in `docs/ui/tokens.md`; Nova implements it once in `src/ui/motion.ts`. Change it here first.

## Motion tokens
| Token | Value | Use |
|---|---|---|
| duration.instant | 100 ms | Press/tap feedback, focus ring |
| duration.fast | 150 ms | Hover, toggles, reduced-motion fades |
| duration.base | 250 ms | Most state changes, banners |
| duration.deal | 300 ms | One card travelling shoe → hand |
| duration.flip | 400 ms | Card flip (hole card) |
| duration.slow | 400 ms | Sheets, modals, drawers entering |
| duration.countUp | 900 ms | Number count-up (bankroll, EV) |
| duration.celebrate | 1200 ms max | Blackjack / big-win moment (never blocks input) |
| stagger.deal | 120 ms | Between dealt cards |
| stagger.list | 60 ms | List/result cards appearing |
| ease.standard | cubic-bezier(0.2, 0, 0, 1) | Moves within the screen |
| ease.enter | cubic-bezier(0, 0, 0.2, 1) | Elements entering (decelerate) |
| ease.exit | cubic-bezier(0.4, 0, 1, 1) | Elements leaving (accelerate), use ~75% of enter duration |
| spring.snappy | stiffness 400, damping 30 | Buttons, toggles, chips settling |
| spring.bouncy | stiffness 260, damping 18 | Chip travel, playful moments only |
| spring.gentle | stiffness 170, damping 26 | Panels, layout shifts |

Motion code sketch for Nova:
```ts
export const duration = { instant: 0.1, fast: 0.15, base: 0.25, deal: 0.3, flip: 0.4, slow: 0.4, countUp: 0.9, celebrate: 1.2 } // seconds (Motion uses seconds)
export const ease = { standard: [0.2, 0, 0, 1], enter: [0, 0, 0.2, 1], exit: [0.4, 0, 1, 1] } as const
export const spring = { snappy: { type: 'spring', stiffness: 400, damping: 30 }, bouncy: { type: 'spring', stiffness: 260, damping: 18 }, gentle: { type: 'spring', stiffness: 170, damping: 26 } } as const
```

## Rules
1. **Purpose test:** every animation must do at least one of: show cause → effect, show where something came from/went, confirm an action, direct attention. Otherwise remove it.
2. **Fast by default:** UI responses 100–250 ms; only the deal, flip, count-up and celebrate tokens go longer.
3. **Never block input** longer than duration.base, except the deal sequence, which unlocks actions as soon as the last card lands.
4. **One focal motion at a time.** Background effects (React Bits backgrounds) stay slow and low-contrast and pause during key moments if they compete.
5. **Animate transform and opacity only** (GPU-friendly); avoid animating blur, width/height, or box-shadow on large elements.
6. **Reduced motion:** when `prefers-reduced-motion: reduce`, replace movement with opacity fades of duration.fast or instant state changes; disable parallax, particles, auto-playing backgrounds. Meaning must survive (text and totals still update). Also offer an in-app "Reduce motion" setting that overrides the OS.

## Review checklist
```
- [ ] Every animation uses a token, no ad-hoc numbers
- [ ] Purpose test passed
- [ ] Reduced-motion variant defined and meaning preserved
- [ ] No input blocked beyond the rules above
- [ ] Runs at 60 fps on a mid-range phone (Vera checks)
```
Handoff: Lumen (visual motion specs), Nova (src/ui/motion.ts), Vera (timing checks).
