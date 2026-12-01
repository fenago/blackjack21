# UX acceptance criteria (first draft)

Owner: Juni → Vera. Timings come from the motion tokens in `micro-interactions.md`. Deterministic Play tests use `?shoe=local&seed=<n>`. Motion checks read `data-motion-state`. Viewports: 1280 × 800 and 390 × 844.

## Play {#play}
**AC-PLAY-01 Bet** (MI-03) Given betting phase, bankroll 1,000, bet 0. When the user activates "Add 25" twice. Then the bet reads 50 within 100 ms of each activation, and Deal becomes enabled.
**AC-PLAY-02 Deal feedback** (MI-01) Given a valid bet. When Deal is activated. Then a card element is visible within 100 ms; 4 cards are face-visible within 1.5 s (API) or 1.0 s (`shoe=local`); the hole card is face down.
**AC-PLAY-03 Actions unlock + focus** (MI-01) Given a deal without blackjack. When the last card lands (`data-motion-state="done"`). Then the first enabled action button has focus within 100 ms, and H/S presses before that moment had no effect.
**AC-PLAY-04 Legal actions only** (MI-04) Given any player turn. Then each action button's enabled state equals the engine's legal actions, and every disabled action exposes its reason via `aria-describedby` (text visible on hover/focus).
**AC-PLAY-05 Dealer turn** (MI-02) Given all player hands stood. Then the dealer total is not shown before the flip ends; pressing Space during the dealer turn reaches the settled state within duration.base.
**AC-PLAY-06 Settle** (MI-05, MI-11) Given a seeded winning hand with bet 10. Then a banner with text "Win +10" and an icon appears, the bankroll DOM text equals 1,010 no later than 900 ms after settle, and Deal is enabled and focused when the banner appears.
**AC-PLAY-07 Loss styling** (MI-06) Given a seeded bust. Then the hand shows "Bust" with the total immediately, no element animates position (no shake), and the banner uses no danger-red token.
**AC-PLAY-08 Coach flag** (MI-07) Given Coach = Flag mistakes and a seeded hard 16 vs dealer 10. When the user presses S. Then the Stand still executes, and a hint "Coach: Hit was the best move." appears within 250 ms, does not cover the focused element, and closes with Esc.
**AC-PLAY-09 Coach tally** Given Coach on and 3 decisions with 1 mistake. Then the tally reads "Matched basic strategy on 2 of 3 decisions."
**AC-PLAY-10 Split** Given a seeded pair of 8s. When P is pressed. Then two hands show, the active one is labelled "Hand 1 of 2", and after hand 1 ends the label and focus move to "Hand 2 of 2".
**AC-PLAY-11 Limits** (MI-03) Given bet 500 (table max). When "Add 5" is activated. Then the bet stays 500 and the text "Table max is 500" is shown (not motion only).
**AC-PLAY-12 Count + shoe** Given Card count on. Then running count, true count and decks left are visible as text; after a reshuffle the running count reads 0 and "Cut card reached. New shoe shuffled." is announced. Shoe meter "N cards left" decreases by exactly the cards dealt.
**AC-PLAY-13 Bankroll empty** Given bankroll below table minimum after settle. Then Deal is disabled and "Reset bankroll to 1,000" is the focused primary action; activating it sets bankroll to 1,000.
**AC-PLAY-14 Phone layout** At 390 px wide: Deal and the full action bar are visible without scrolling; every action/chip target is ≥ 44 × 44 px; no horizontal scroll.

## Keyboard {#keyboard}
**AC-KEY-01** H = Hit, S = Stand, D = Double, P = Split, R = Surrender, each only when that action is enabled; otherwise no effect.
**AC-KEY-02** Space or Enter starts the deal in the betting phase when focus is on the body, the table, or Deal (focused buttons/inputs keep their native Enter/Space behavior).
**AC-KEY-03** Shortcuts do nothing while focus is in a text/number input or a sheet is open. Shortcuts are case-insensitive and ignore Ctrl/Cmd/Alt combos.
**AC-KEY-04** "?" opens the Shortcuts sheet; Esc closes any sheet and returns focus to its opener.
**AC-KEY-05** A full hand, the Settings sheet and a full Lab run (setup → Run → Cancel/results) are completable keyboard-only, with a visible focus ring on every focused control.

## Screen reader (one polite `role="status"` region per screen) {#sr}
**AC-SR-01 Deal** Region text: "You have 10 of hearts and 6 of spades, hard 16. Dealer shows 9 of clubs." Cards are named by rank and suit words, never codes like "0H" or file names.
**AC-SR-02 Hit** "You drew 5 of clubs. Hard 21."
**AC-SR-03 Dealer** "Dealer has 10 of spades and 9 of clubs, 19." or "Dealer busts with 24."
**AC-SR-04 Result** "You win 10. Bankroll 1,010." / "Blackjack! You win 15. Bankroll 1,015." / "You bust with 23. You lose 10. Bankroll 990." / "Push. Your 10 is returned." One message per event; count-up digits are not announced.
**AC-SR-05 Coach** "Coach: best move was Hit." (flag) / "Coach suggests Stand." (show best move).
**AC-SR-06 Lab** Announces "Simulation 25% complete." at 25/50/75% only, then the verdict sentence on completion; "Simulation cancelled." on cancel.
**AC-SR-07 Notices** Every toast in states.md is announced with the same copy; focus does not move.

## Lab {#lab}
**AC-LAB-01 Empty preset** Given first visit. Then the preset card is shown, and activating "Run this comparison" starts Basic vs Hi-Lo, 100,000 hands in ≤ 1 interaction.
**AC-LAB-02 Validation** With 1 strategy, Run is disabled with "Pick at least 2 strategies to compare."; with 4 picked, the 5th is disabled with "Compare up to 4 at once."
**AC-LAB-03 Progress** While running, the progress text/value updates at least once per second and at most 5 times per second, and setup controls are disabled.
**AC-LAB-04 Cancel** Cancel stops progress within 500 ms; partial results are tagged "Partial" with the cancelled copy; cancel under 1% returns to setup with "Cancelled before enough hands to show results."
**AC-LAB-05 Results order** DOM and visual order: verdict → strategy cards → bankroll chart → comparison table; focus moves to the results heading.
**AC-LAB-06 Verdict honesty** When any two strategies' 95% ranges overlap, no "Best" label appears and the verdict contains "Too close to call". Every EV shows a sign, %, and the hand count.
**AC-LAB-07 Reproducible** Same rules, strategies, hands and seed twice → identical numbers.
**AC-LAB-08 Error** Given the worker throws. Then the failed copy shows, settings are unchanged, and Retry restarts the same run.
**AC-LAB-09 Chart alternative** The bankroll chart has a text summary and "View as table" exposing the same data; lines are distinguishable without color (labels/dash).
**AC-LAB-10 Background run** Navigating to Play during a run keeps it running; the nav shows "Lab NN%".

## States and fallback {#states}
**AC-STATE-01 Offline shoe** Given the API is blocked. When Deal is activated. Then cards are shown within 3.5 s, the "Offline shoe" badge is visible, the toast copy matches states.md, and the hand is playable to settle.
**AC-STATE-02 Deck expired** Given the API returns 404 for the deck. Then the next hand deals on a new shoe, "New shoe shuffled." is shown, and the count resets.
**AC-STATE-03 Mid-hand failure** Given the API fails after the deal. When the user hits. Then the hand continues (no lost bet, no error screen) and the reshuffle happens only after settle.
**AC-STATE-04 Broken image** Given card images fail. Then each card shows a text card with rank and suit symbol and keeps its accessible name.
**AC-STATE-05 No raw errors** No main message contains an HTTP status code, stack trace or the word "undefined".

## Motion and themes {#motion}
**AC-MOTION-01 Deal timing** 4-card deal completes ≤ 700 ms after card data is available (target 660 ms).
**AC-MOTION-02 Reduced motion** With `prefers-reduced-motion: reduce` or Settings "Reduce motion: On": no element translates, rotates or scales; transitions are opacity ≤ 150 ms; all text/totals/announcements are identical to the full-motion run.
**AC-MOTION-03 Celebration** Blackjack celebration ends ≤ 1,200 ms and pressing Deal during it starts the next hand immediately.
**AC-MOTION-04 Results reveal** All result numbers reach final values ≤ 1,500 ms after `done`; in reduced motion they are final on first paint.
**AC-MOTION-05 Count-up** The accessible name/hidden text of an animated number equals the final value from the first frame.
**AC-THEME-01** Dark theme on first visit; Light/Match system switch persists across reloads; both pass WCAG 2.2 AA contrast (Lumen's tokens, Vera's axe run).
**AC-THEME-02** With `prefers-reduced-transparency: reduce` or `prefers-contrast: more`, panels render solid (no backdrop blur).
**AC-DISC-01** "Educational simulator. No real money." is visible in the footer on `/` and `/lab` without opening anything; the full disclaimer opens in a sheet.
