# Micro-interactions (first-draft starter set)

Owner: Juni (behavior). Lumen adds visual motion detail; Nova builds; Vera tests.
Timing uses only the motion tokens below (source of truth: motion-ux-principles; Nova implements once in `src/ui/motion.ts`).

## Motion tokens
| Token | Value | | Token | Value |
|---|---|---|---|---|
| duration.instant | 100 ms | | stagger.deal | 120 ms (start-to-start) |
| duration.fast | 150 ms | | stagger.list | 60 ms |
| duration.base | 250 ms | | ease.standard | cubic-bezier(0.2, 0, 0, 1) |
| duration.deal | 300 ms | | ease.enter | cubic-bezier(0, 0, 0.2, 1) |
| duration.flip | 400 ms | | ease.exit | cubic-bezier(0.4, 0, 1, 1), ~75% of enter |
| duration.slow | 400 ms | | spring.snappy | stiffness 400, damping 30 |
| duration.countUp | 900 ms | | spring.bouncy | stiffness 260, damping 18 |
| duration.celebrate | 1200 ms max | | spring.gentle | stiffness 170, damping 26 |

## Global rules
1. Feedback within 100 ms of every user action, even while the API is pending.
2. Information first: totals and result text are correct no later than the animation ends; screen readers get the final value, never intermediate ones.
3. Never block input beyond duration.base, except the deal sequence (actions unlock when the last card lands).
4. Animate transform and opacity only. One focal motion at a time.
5. **Reduced motion** = OS `prefers-reduced-motion: reduce` OR Settings "Reduce motion: On". Movement becomes duration.fast opacity fades or instant changes. Meaning, text and order are kept.
6. Every animated element exposes `data-motion-state` = `idle | running | done`.
7. One polite live region per screen (`role="status"`); messages below are exact copy.
8. Sound: not in first draft.

---

### MI-01 Card deal
- **Feeling:** anticipation.
- **Trigger:** Deal (system deals P, D, P, D-hole) or Hit/Double/Split (one card).
- **Rules:** cards travel from the shoe to their hand in deal order. Animation starts optimistically face-down on Deal; faces show when data arrives. Actions stay locked until the last card lands; keypresses before that are ignored.
- **Feedback:** slide from shoe + small rotation settle; each hand total updates as its card lands. If data is later than 1 s, the shoe shows a subtle "Dealing…" shimmer.
- **Timing:** duration.deal per card, ease.enter, stagger.deal. 4-card deal finishes 660 ms after data arrives (3 × 120 + 300).
- **Reduced motion:** cards fade in place (duration.fast), all four together; totals update at once.
- **Accessibility:** after the deal: "You have 10 of hearts and 6 of spades, hard 16. Dealer shows 9 of clubs." Hit: "You drew 5 of clubs. Hard 21." Focus moves to the first enabled action.
- **Never:** shows a half-dealt hand without explanation.
- **AC:** AC-PLAY-02, AC-PLAY-03, AC-MOTION-01.

### MI-02 Hole-card flip
- **Feeling:** suspense, then clarity.
- **Trigger:** dealer turn begins, or dealer blackjack found on peek.
- **Rules:** dealer total appears only after the flip; dealer draws follow with duration.base pause between cards. Space/Enter during the dealer turn skips straight to the settled state.
- **Feedback:** 3D Y-axis flip.
- **Timing:** duration.flip, ease.standard.
- **Reduced motion:** crossfade back → face, duration.fast; dealer cards appear without travel.
- **Accessibility:** one message when the dealer finishes: "Dealer has 10 of spades and 9 of clubs, 19." or "Dealer busts with 24."
- **AC:** AC-PLAY-05, AC-MOTION-02.

### MI-03 Chip bet
- **Feeling:** tactile confidence.
- **Trigger:** click/tap/Enter on a chip (5, 25, 100, 500); Clear button.
- **Rules:** adds the chip value; bet capped at min(bankroll, table max). Over-limit tap: bet unchanged, gentle chip nudge + text "Table max is 500" (or "Bet can't exceed your bankroll"). Only active in the betting phase.
- **Feedback:** press scale 0.96 → back; chip travels to the bet circle and stacks; bet amount updates immediately.
- **Timing:** press duration.instant; travel spring.bouncy; settle spring.snappy.
- **Reduced motion:** chip appears on the stack (duration.fast fade); no nudge, text only.
- **Accessibility:** chips are buttons named "Add 25". Bet amount has `aria-live="polite"`: "Bet 35." No drag needed.
- **AC:** AC-PLAY-01, AC-PLAY-11.

### MI-04 Action press (Hit · Stand · Double · Split · Surrender)
- **Feeling:** responsive, in control.
- **Trigger:** click/tap, or keys H S D P R.
- **Rules:** fixed order always; only engine-legal actions enabled; disabled buttons show a reason on hover/focus (`aria-describedby`). Keyboard shortcut labels visible in tooltips. Double shows the new bet.
- **Feedback:** pressed state within duration.instant (scale 0.97, spring.snappy); the resulting card or hand change follows (MI-01).
- **Reduced motion:** pressed state is a color/outline change, no scale.
- **Accessibility:** native `<button>`s; shortcuts don't fire while focus is in a text/number input or a sheet is open.
- **AC:** AC-KEY-01..05, AC-PLAY-04.

### MI-05 Win / Blackjack
- **Feeling:** delight, never blocking.
- **Trigger:** settle with a winning hand.
- **Rules:** banner per hand. Blackjack gets a one-time short glow/shimmer (≤ duration.celebrate). Deal is enabled the moment the banner is readable; pressing Deal ends the celebration instantly.
- **Feedback:** banner "Win +10" / "Blackjack! +15" with icon; bankroll count-up (MI-11).
- **Timing:** banner enters duration.base ease.enter; celebration ≤ duration.celebrate.
- **Reduced motion:** banner fades in (duration.fast); static gold accent, no particles or shimmer.
- **Accessibility:** "Blackjack! You win 15. Bankroll 1,015." Icon + text, never color alone.
- **AC:** AC-PLAY-06, AC-MOTION-03.

### MI-06 Bust / Lose / Push / Surrender
- **Feeling:** clear, not punishing.
- **Trigger:** player bust (immediate), or settle with loss/push/surrender.
- **Rules:** bust is shown on the hand as soon as it happens ("Bust, 23"). No shake, no red flashing; loss uses neutral styling.
- **Feedback:** calm banner "Bust" / "Dealer wins" / "Push, bet returned" / "Surrendered, half bet returned".
- **Timing:** duration.base.
- **Reduced motion:** fade, duration.fast.
- **Accessibility:** "You bust with 23. You lose 10. Bankroll 990." / "Push. Your 10 is returned."
- **AC:** AC-PLAY-07.

### MI-07 Coach hint and mistake flag
- **Feeling:** gentle guidance.
- **Trigger:** Coach "Flag mistakes" or "Show best move" and the player picks a non-basic-strategy action; or "Show best move" at each decision.
- **Rules:** never blocks or undoes the action. One hint per decision; replaced at the next decision; dismissible (× or Esc). Session tally updates after each decision.
- **Feedback:** glass hint anchored above the action bar: "**Coach: Hit was the best move.** 16 vs dealer 10: standing loses more often." Show-best-move mode: "Coach" badge on the recommended button.
- **Timing:** enter duration.base ease.enter (slide 8 px + fade); exit duration.fast.
- **Reduced motion:** fade only, duration.fast.
- **Accessibility:** "Coach: best move was Hit." / "Coach suggests Stand." Hint must not cover the focused button (WCAG 2.4.11).
- **AC:** AC-PLAY-08, AC-PLAY-09.

### MI-08 Simulation progress
- **Feeling:** trust that it's working.
- **Trigger:** Run.
- **Rules:** progress bar + "312,000 of 1,000,000 hands (31%)" + per-strategy live average. UI updates throttled to ≤ 5/s. Cancel always enabled; it stops the run within 500 ms.
- **Feedback:** bar fills smoothly between updates (duration.base, ease.standard).
- **Reduced motion:** bar jumps to each new value; no shimmer.
- **Accessibility:** native `<progress>` (or `role="progressbar"` with valuenow). Announce only at 25/50/75%: "Simulation 50% complete." Not every update.
- **AC:** AC-LAB-03, AC-LAB-04, AC-SR-06.

### MI-09 Results reveal
- **Feeling:** "aha".
- **Trigger:** simulation done.
- **Rules:** order: verdict → strategy cards → chart → table. Verdict text appears first and complete (never typed out). Focus moves to the results heading.
- **Feedback:** verdict fades up; cards enter with stagger.list; key numbers count up (MI-11); chart lines draw left → right once (duration.slow); "Best" label appears last.
- **Reduced motion:** everything appears at final values with one duration.fast fade.
- **Accessibility:** announce the verdict sentence. Chart has a text alternative and "View as table".
- **AC:** AC-LAB-05, AC-LAB-06, AC-MOTION-04.

### MI-10 Notice / toast (offline shoe, new shoe, shuffling)
- **Feeling:** calm, informed.
- **Trigger:** system events in `states.md`.
- **Rules:** never during a decision if avoidable; never covers the action bar or focused element; auto-dismiss after 6 s unless it has an action; persistent badges (Offline shoe) stay until resolved.
- **Timing:** enter duration.base ease.enter; exit duration.fast ease.exit.
- **Reduced motion:** fade, duration.fast.
- **Accessibility:** polite announcement of the same copy; focus not moved.
- **AC:** AC-STATE-01..04.

### MI-11 Count-up (bankroll, Lab numbers)
- **Feeling:** reward, momentum.
- **Trigger:** bankroll change on settle; Lab result numbers on reveal.
- **Rules:** counts from old to new value; if a new value arrives mid-count, jump to it. Signs and units stay visible throughout. Skip when delta is 0.
- **Timing:** duration.countUp, ease.standard.
- **Reduced motion:** final value shown instantly.
- **Accessibility:** animated digits are `aria-hidden`; a visually hidden span holds the final value. Final value is in the DOM text by animation end.
- **AC:** AC-PLAY-06, AC-MOTION-05.
