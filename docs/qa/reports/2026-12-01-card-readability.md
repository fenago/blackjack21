# QA Report: Play screen card readability

- **Date:** 2026-12-01
- **Build under test:** local production build (`npm run build`), served with SPA fallback by `tests/e2e/support/static-server.mjs`. Two builds:
  - **Baseline:** the dist that was already built when I started (still renders the API SVGs, `--card-w` 112 px, `--card-fan` 0.40), snapshot in `playwright/.cache/dist-baseline`.
  - **After fix:** rebuilt at 20:38 UTC after Nova's done signal (PlayingCard uses `card.image` PNG; `docs/ui/screenshots/play-desktop-2000.png` present), snapshot in `playwright/.cache/dist-fix`.
  - The live Netlify site is blocked from this sandbox, so no deploy ID. I did not run git, so no commit SHA.
- **Requested by:** Ace (Dr. Lee's report "Nobody can see the cards", 2000×1125 dark)
- **Verdict:** **FAIL** (big improvement; 2 open Major failures)
- **Summary for Dr. Lee:** After Nova's fix the cards are real, full-size card faces with readable corners on every overlapped card, the dealer row stays clear of the header, and Surrender is gone. The view you reported (2000×1125) passes every check, as do 1440×900 and the phone during play. Two things still fail. On a 1280×720 laptop the cards are smaller than the agreed 120 px minimum (77 to 104 px; still legible, see the screenshots). On a phone's first visit, the Deal button is half hidden behind the bottom tab bar.

## How it was tested

Suite: `tests/e2e/card-readability.spec.ts` (how to run it: `docs/qa/test-plan.md`). Chromium (Playwright 1.63), dark theme, motion on (default), first-visit intro dismissed except in the `deal-first-visit` scenario.
Viewports: 2000×1125, 1440×900, 1280×720, 390×844 (mobile emulation, DPR 2).
Seeded hands: `deal` seed 1 (J,10 vs K), `deal-first-visit` seed 1 with the intro open, `hit-3plus` seed 7 (5,3 → 4 cards, hard 19), `split` seed 21 (8,8 vs 8 → split).
16 tests × 9 checks = 144 check results per run. Card images come from the API's GitHub repo (the same files the API serves) via `page.route`.

| Run | Tests | Checks failed |
|---|---|---|
| Baseline | 0/16 pass | 69/144 |
| After fix | 11/16 pass | 5/144 |

Per-test JSON (every measured value) and screenshots: `docs/qa/reports/img/card-readability/baseline/` and `docs/qa/reports/img/card-readability/after-fix/`.

## Results

| # | Area | Check | Source of truth | Baseline | After fix | Evidence (after fix unless noted) |
|---|------|-------|-----------------|----------|-----------|-----------------------------------|
| 1 | E2E | RC-01 Face-up card images loaded (naturalWidth > 0) | Brief; AC-STATE-04 | PASS (SVGs loaded, but see RC-04) | PASS | all 16 tests: `*.png nw=226` |
| 2 | E2E | RC-02 Card width ≥ 120 px (≥ 1280 wide) / ≥ 60 px (phone) | Brief | FAIL: 112 px at every desktop size | **FAIL at 1280×720** (77 to 104 px); PASS at 2000, 1440 and phone | `laptop-1280x720-*.json`; F1 |
| 3 | E2E | RC-03 Overlapped cards keep ≥ 50% of their width visible | Brief | FAIL: 38 to 40% (e.g. 45 px of 112) | PASS (fan 0.55: about 55% visible) | `desktop-2000x1125-hit-3plus-closeup.png` |
| 4 | E2E | RC-04 Corner index ink in the top-left corner (pixel check, ≥ 3%) | Dr. Lee report | FAIL: 0.0% on every card (tiny centred SVG art, no index) | PASS | `*-closeup.png`; values in JSON |
| 5 | E2E | RC-05 Dealer label in viewport, on top, not under header | Dr. Lee report | FAIL at 1280×720 (label at y = −141, scrolled under the header) | PASS | `laptop-1280x720-hit-3plus.png` |
| 6 | E2E | RC-06 Every action button fully in viewport and not covered | Dr. Lee report | PASS in my runs (Dr. Lee's cut-off bar not reproduced; see risks) | PASS | `desktop-2000x1125-*.png` |
| 7 | E2E | RC-07 No card or card back intersects the header | Dr. Lee report | FAIL at 1280×720 (dealer cards at y = −102, blurred behind the glass header) | PASS | baseline `laptop-1280x720-deal.png` |
| 8 | E2E | RC-08 Surrender not rendered when the rules disallow it | Default rules: surrender `none` (CLAUDE.md) | FAIL: rendered disabled, at 45% opacity (looks struck through) | PASS | `desktop-2000x1125-hit-3plus.png` (4 buttons) |
| 9 | E2E | RC-00 Deal button reachable before the deal | AC-PLAY-02 / brief "action bar cut off" | FAIL: phone first visit, under the tab bar | **FAIL: phone first visit** | `phone-390x844-first-visit-predeal.png`; F2 |
| 10 | Visual | Human review: could a player read every card? | Dr. Lee report | FAIL: blank white cards, only slivers of overlapped cards | PASS at 2000, 1440 and phone; 1280: legible but small | screenshots below |

Key screenshots (all under `docs/qa/reports/img/card-readability/`):
- Before: `baseline/desktop-2000x1125-hit-3plus.png`, `baseline/desktop-2000x1125-hit-3plus-closeup.png`, `baseline/laptop-1280x720-hit-3plus.png`
- After: `after-fix/desktop-2000x1125-hit-3plus.png`, `after-fix/desktop-1440x900-split.png`, `after-fix/laptop-1280x720-deal-first-visit.png`, `after-fix/phone-390x844-split.png`, `after-fix/phone-390x844-first-visit-predeal.png`

## Failures

### F1: Cards below the 120 px minimum at 1280×720
- **Severity:** Major (the brief's acceptance threshold is not met; legibility is acceptable, but this is a common laptop size)
- **Owner:** Nova (frontend-developer). If 120 px cannot fit at 720 px height, Lumen (ui-designer) and Juni (ux-cx-designer) must agree a different floor, and Ace takes it to Dr. Lee. QA will not lower the threshold on its own.
- **Steps to reproduce:** 1. Viewport 1280×720, dark. 2. Open `/?shoe=local&seed=1`, add a 10 chip, Deal. 3. Measure `[data-card]` width.
- **Expected:** ≥ 120 px at viewports ≥ 1280 wide (brief).
- **Actual:** 104 px (`deal`, `hit-3plus`), 103 px (`split`), **77 px** with the first-visit intro open (`deal-first-visit`). The height-fitted table shrinks the cards to make room for the intro.
- **Evidence:** `after-fix/laptop-1280x720-deal-first-visit.png`, `after-fix/laptop-1280x720-*.json` (RC-02)
- **Retest:** pending

### F2: Phone first visit: Deal button hidden behind the bottom tab bar
- **Severity:** Major (the primary action is partly covered on a player's first screen)
- **Owner:** Nova (frontend-developer)
- **Steps to reproduce:** 1. Viewport 390×844 mobile, fresh storage (intro shown). 2. Open `/?shoe=local&seed=1`, tap the 10 chip. 3. Do not scroll.
- **Expected:** The Deal button is fully visible and tappable above the tab bar (the sticky controls sit at `bottom: 64px + safe area`).
- **Actual:** Deal spans y 769 to 821 while the tab bar starts at y 779. `elementFromPoint` at the button's center returns the tab bar's "Play" link (`a.relative.flex.min-h-14`). After "Got it" the layout fits (RC-00 passes in the other phone tests).
- **Evidence:** `after-fix/phone-390x844-first-visit-predeal.png`, `after-fix/phone-390x844-deal-first-visit.json`
- **Retest:** pending

## Observations (not failures, for Nova)
- When focus moves to Hit after the deal, the "Hit H" tooltip opens on its own (visible on desktop and phone screenshots) and overlaps the edge of the player well. A keyboard-shortcut tooltip on a touch phone is noise. Suggest showing it only on hover or `:focus-visible` from the keyboard.
- Phone split: hand 2 sits off-screen in the snap row (by design, per `docs/ui/screens/play.md`). The overlap and width checks pass for both hands, but only hand 1 is visible without swiping.

## Not covered / risks
- **Dr. Lee's "action bar cut off at the bottom" at 2000×1125 did not reproduce** in either build. Her 2000×1125 was probably the window or screen size, which leaves a smaller viewport after browser chrome and OS scaling. The 1280×720 run is the closest stand-in, and it passes RC-06 after the fix. Recommend that Dr. Lee re-checks the Deploy Preview once deployed.
- Chromium only. WebKit/Safari was not run (not in this brief); it renders `backdrop-filter` differently.
- Light theme was not run (the report was in dark).
- Not tested against the live Netlify site or the real API (both blocked here). Images were served from the API's GitHub repo with identical files.
- Reduced motion was not run in this suite.

## Sign-off
Vera (qa-verification). Release gate: PASS requires zero open Critical/Major failures. **2 Major open (F1, F2) → FAIL.**
