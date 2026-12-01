# Visual motion specs (MV-01 … MV-13)

Owner: Lumen. Behaviour and feeling: Juni, `docs/ux/micro-interactions.md` (MI-xx). Token values: the motion-ux-principles skill; code in `src/ui/motion.ts` (`duration`, `ease`, `spring`, `stagger`, `distance`, `transition`, `variants`) and the `--motion-*` vars in `src/ui/theme.css`. **Only token names appear below. No raw timings in components.**

Global visual rules:
- Animate `transform` and `opacity` only. Shadows change by fading the opacity of a pre-rendered `::after` layer (`.playing-card::after` uses `--card-lift`). Never animate `backdrop-filter`, blur radius, width/height or box-shadow.
- Each animated element sets `data-motion-state="idle|running|done"` (set `running` in `onAnimationStart`, `done` in `onAnimationComplete`).
- Reduced motion = OS setting or Settings "On" (`useReducedMotion()` OR'd with the app setting). Every spec has a reduced row; meaning and order are always kept.
- One focal motion at a time. Aurora pauses (`paused` prop) during deal, flip, result and the whole Lab run.

---

### MV-01 Card deal (MI-01)
| Property | From | To | Token |
|---|---|---|---|
| translate x/y | shoe centre (measured: `shoeRect.center − slotRect.center`) | slot (0,0) | duration.deal, ease.enter |
| rotate | `distance.dealRotateFrom` (−8°) | settle jitter: −1.5° · 0° · +1.5°, deterministic by card index | same |
| scale | `distance.dealScaleFrom` (0.92) | 1 | same |
| lift shadow `--card-lift` | 1 | 0 on landing | duration.fast, ease.standard (starts when travel ends) |
| face | back (face-down, optimistic) | stays back until data, then MV-02-lite | — |

- Stagger: `stagger.deal` start-to-start, in order P, D, P, D-hole. Hit, Double and Split deal one card with no stagger. Use `variants.card` with `custom={i}`.
- Layering: in-flight cards at z 20 + i (later cards over earlier ones). They render in a fixed-position overlay layer so they can cross the wells, then re-parent into the hand with `layoutId={card.id}` on landing, so there's no jump.
- Fan: the slot x is `i * --card-w * --card-fan`. When a hand grows, the existing cards don't move; the new card lands at the end.
- **Face reveal when data arrives** (optimistic deal): if the card has landed, run MV-02 with `duration.fast` instead of `duration.flip` (a quick turn, not a dramatic one). If it's still in flight, swap the face at landing with no flip.
- **Reduced:** no travel or rotation. Cards fade in place, opacity 0→1, `reducedFade`, all four together (Juni's MI-01). Totals update at once.
- `data-motion-state` sits on the hand container: `running` from the first card's start to the last card's landing; actions unlock on `done`.

### MV-01b Shoe "Dealing…" shimmer (api-slow, > 1 s)
- A sheen sweeps across the shoe object: a `linear-gradient(105deg, transparent 40%, rgb(255 255 255 / .35) 50%, transparent 60%)` overlay moves `translateX(-100% → 100%)`, duration.celebrate, linear, repeating while slow. The label "Dealing…" fades in with duration.fast.
- **Reduced:** no sweep, label only.

### MV-02 Hole-card flip (MI-02)
| Property | From | To | Token |
|---|---|---|---|
| `.card-3d__inner` rotateY | 0° (back visible) | 180° (front visible) | duration.flip, ease.standard |
| translateY | 0 → −4px at 50% → 0 | | same (keyframes `[0, -4, 0]`) |
| lift shadow `--card-lift` | 0 → 0.6 at 50% → 0 | | same |

- Structure: `.card-3d` (perspective 800px = `distance.flipPerspective`) > `.card-3d__inner` (preserve-3d) > two `.card-3d__face` (back, and front with `rotateY(180deg)`). `backface-visibility: hidden` does the face swap at exactly 50%.
- The dealer total pill content changes from "Shows 9" to "19" on flip complete (opacity crossfade, duration.fast).
- Dealer draws after the flip: MV-01 single card, with a gap of duration.base between cards (Juni). Space/Enter skips: jump everything to the final state and set `done`.
- **Reduced:** crossfade back → face, `reducedFade`. No rotation.

### MV-03 Chip bet (MI-03)
| Phase | Property | Values | Token |
|---|---|---|---|
| Press | scale | 1 → `distance.chipPressScale` (0.96) → 1 | transition.chipPress (duration.instant) then spring.snappy back |
| Travel | translate | tray chip centre → bet-circle stack top (`-n * distance.chipStackOffset` Y) | spring.bouncy (transition.chipTravel) |
| Travel | scale | 1 → 0.86 (tray 56 → stack 48) | spring.bouncy |
| Travel | rotate | 0 → random ±12° → 0 (deterministic by count) | spring.bouncy |
| Land | translateY | −6px → 0 | spring.snappy (chipSettle) |

- A clone flies in the overlay layer; the tray chip stays put. The stack adds a chip at landing. The bet amount ("Bet 35") updates **immediately on tap**, not at landing (Juni: within 100 ms).
- Over-limit nudge: the tapped chip `x: [0, -4, 4, -2, 0]` (`distance.chipNudgeX`), duration.base, ease.standard, plus the warning text fading in with duration.fast. No travel.
- Clear: the stack chips return to the tray, all at once, duration.base ease.exit, opacity → 0 at the end.
- Settle win: payout chips (same denominations) travel from the dealer side (top centre) to the bet stack with spring.bouncy and `stagger.list`, max 5 visual chips. Loss: stack chips travel up to the dealer side with transition.clearTable and fade. Push: the stack pulses scale 1 → 1.04 → 1 with duration.base. That is the only neutral cue, and it's paired with the banner text.
- **Reduced:** chip appears on the stack with a fade (`reducedFade`), no press scale, no nudge (text only), no payout travel.

### MV-04 Action buttons (MI-04)
| State | Property | Values | Token |
|---|---|---|---|
| Hover (pointer: fine) | background | glass tint → `rgb(255 255 255 / .08)` overlay (light: `rgb(11 18 32 / .05)`) | transition.hover (duration.fast) |
| Press | scale | 1 → `distance.pressScale` (0.97) | spring.snappy |
| Release | scale | → 1 | spring.snappy |
| Enable/disable | opacity of label+icon | 0.45 ↔ 1 | duration.fast |

- No scale on hover. The primary (accent) button hover changes the fill to `--accent-hover`; press uses `--accent-pressed`.
- The coach "best move" badge enters with opacity + scale 0.9 → 1, duration.base, ease.enter.
- **Reduced:** press = background change to the pressed colour, no scale (`--motion-press-scale: 1`).

### MV-05 Win / Blackjack (MI-05)
**Banner (all results):** `variants.banner`: opacity 0 → 1, y `distance.riseBanner` (12px) → 0, scale 0.98 → 1, duration.base ease.enter. Exit (on Deal): opacity → 0, duration.fast ease.exit.

**Win:** banner + amount count-up (MV-11) + payout chips (MV-03). The `CircleCheck` icon gets a scale 0.6 → 1 pop with spring.snappy.

**Blackjack celebration** (≤ duration.celebrate, never blocks Deal; pressing Deal cancels it):
| Layer | Motion | Token |
|---|---|---|
| Title "Blackjack!" | ShinyText single sweep (`trigger="view"`, `speed={duration.celebrate}`), colour `--accent` → shine #FFF3C4 | duration.celebrate |
| Banner border glow | `.glow-accent` layer opacity 0 → 1 (stays) | duration.base |
| Particles | ≤ 24 gold specks (4–6px circles, `--accent` and #FFF3C4) from the banner centre, `y −40…−90px`, `x ±120px`, opacity 1 → 0, scale 1 → 0.6 | duration.celebrate, ease.exit. A CSS/Motion `<span>` pool, no canvas lib |
| Player hand | active well outline `--accent` opacity 0 → 1 → 0 | duration.celebrate |

- **Reduced:** banner fade (`reducedFade`), static `.glow-accent`, plain accent title (ShinyText `disabled`), no particles.
- **Low-power** (≤ 4 cores or Save-Data): no particles, the shimmer stays.

### MV-06 Bust / Lose / Push / Surrender (MI-06)
- Bust is shown on the hand immediately: the total pill's content crossfades to "Bust 23" (duration.fast), and the hand's cards dim to opacity 0.7 (duration.base). **No shake and no red.**
- Banner as MV-05 (variants.banner) with neutral styling. Loss chips travel to the dealer (MV-03). Push: stack pulse (MV-03).
- **Reduced:** fade only (`reducedFade`).

### MV-07 Coach hint (MI-07)
`variants.hint`: enter opacity 0 → 1, y 8px (`distance.riseHint`) → 0, duration.base ease.enter. Exit opacity → 0, duration.fast ease.exit. The arrow is part of the same element (it moves with it). **Reduced:** `variants.fadeReduced`.

### MV-08 Simulation progress (MI-08)
| Element | Motion | Token |
|---|---|---|
| Progress indicator | `transform: translateX(-(100-p)%)` tween to each new value (updates ≤ 5/s, `simUiThrottleMs` 200) | transition.progress (duration.base, ease.standard) |
| Indicator sheen | a 30%-wide `rgb(255 255 255 / .35)` gradient sweeping left → right inside the fill, linear, repeating | duration.celebrate per sweep |
| Live EV numbers | text replaced in place (no count-up mid-run; numbers must be readable) | — |
| Live range band | `scaleX` from the band centre toward the new width; point marker `x` | transition.progress |
| Run area ↔ progress block | crossfade + height via `layout` | spring.gentle (transition.layout) |

- **Reduced:** the bar jumps to each value (no tween), no sheen, and the band jumps.
- On complete: the bar fills to 100% then the block fades out (duration.fast) while the results start MV-09.

### MV-09 Results reveal (MI-09)
Order and timing (t = 0 at worker `done`):
| t | Element | Motion | Token |
|---|---|---|---|
| 0 | Verdict panel | opacity 0 → 1, y 12 → 0. The **text is complete at once**; only the panel moves | duration.base, ease.enter |
| 0 | Verdict number | count-up from 0 (MV-11) | duration.countUp |
| + stagger.list × (1..n) | Strategy cards | `variants.listItem`, `custom={i}`: opacity 0 → 1, y 12 → 0 | duration.base, ease.enter, stagger.list |
| with each card | Stat-tile values | count-up (MV-11) | duration.countUp |
| after the last card starts | **MV-09c** Chart lines | draw left → right (Recharts `animationDuration={400}` = duration.slow, `animationEasing="ease-out"`, one line at a time with `animationBegin={i * 60}` = stagger.list) | duration.slow |
| after the chart | Table | opacity 0 → 1 | duration.base |
| last | "Best" badge | opacity 0 → 1, scale 0.9 → 1 | spring.snappy |

- Total ≤ ~1.2 s for 4 strategies. Focus moves to the results heading at t = 0 (Juni).
- **Reduced:** everything appears at final values with one `reducedFade` on the results container. Recharts `isAnimationActive={false}`.

### MV-10 Toast, sheets (MI-10 + shell)
- Toast: `variants.toast`. Enter from the top: opacity 0 → 1, y −12 → 0, duration.base ease.enter. Exit: opacity → 0, duration.fast ease.exit.
- Sheet (phone bottom sheet / desktop dialog): `variants.sheet`. Enter: opacity + y 24px → 0, spring.gentle. Exit: y 12, opacity → 0, `exitOf(duration.slow)` ease.exit. Scrim: opacity 0 → 1 duration.base / exit duration.fast.
- **Reduced:** fades only (`variants.fadeReduced`).

### MV-11 Count-up (MI-11)
- Bankroll, payout, verdict number, stat tiles: React Bits **CountUp** (`mode="count"`), `duration={duration.countUp}` (0.9 s). Easing patched to ease.standard (see manifest overrides). `className="tabular"` so the width never jitters. Signs and units (`prefix`/`suffix`) stay visible the whole time.
- Bankroll payout: count from the old to the new value. A new value mid-count jumps (Juni). Skip when delta = 0.
- The delta label ("+15") fades in next to the bankroll (duration.fast); colour `--success` for gains, `--text-secondary` for losses.
- **Reduced:** CountUp already finishes instantly under the OS setting. For the in-app setting pass `duration={0}` too. The screen-reader text is the final value (CountUp renders an `sr-only` final value; animated digits are `aria-hidden`).

### MV-12 Table clear (next Deal)
*(Not in Juni's set yet; flagged to Juni.)* When Deal is pressed after settle: all cards and the result pills move `x −24, y −24` (`distance.clearTableDrift`, toward the discard at top-left) with opacity → 0, transition.clearTable (duration.base, ease.exit), all together. The new deal starts once it completes (≤ duration.base, within the "don't block beyond base" rule). **Reduced:** opacity only, `reducedFade`.

### MV-13 Split (MI-01/04)
On Split, the second card of the pair moves to the new hand's slot (`layoutId` shared, spring.gentle). Wells reflow with `layout` (spring.gentle). Then each hand gets its second card through MV-01. The active-hand outline and lift (`distance.activeHandLift`) move between hands with spring.gentle. On phone the row scrolls the active hand to the centre (`scrollIntoView({behavior: reduced ? 'auto' : 'smooth', inline: 'center'})`). **Reduced:** no layout animation (instant), outline swaps instantly.

---

## Ambient background (Aurora)
- Speed `0.25`, `amplitude 0.6`, `blend 0.6`, `opacity 0.35`, no mouse interaction and no intro. Paused during MV-01, MV-02, MV-05 and on `/lab`. Not mounted in reduced motion, light theme or low-power mode (static `.bg-felt` instead). Exact props are in the component manifest.

## QA hooks for Vera
- Measure `data-motion-state` transitions against: MV-01 4-card deal = 3 × stagger.deal + duration.deal = 660 ms after data; MV-02 = duration.flip; MV-09 total ≤ 1.3 s.
- 60 fps target during MV-01, MV-02 and MV-03 on a mid-range phone, with Aurora on.
