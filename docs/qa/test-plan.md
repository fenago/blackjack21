# Blackjack21 QA test plan

Owner: Vera (qa-verification). Report format: `.claude/skills/e2e-testing/qa-report-template.md`; reports go in `docs/qa/reports/`.
Release gate and the full set of suites (unit, strategy validation, statistical checks, E2E, API failure, a11y, motion, visual, performance) are defined in the e2e-testing skill. This file lists the suites that exist and how to run them.

## Suites

| Suite | Location | Run |
|---|---|---|
| Unit + engine + UI components (Vitest) | `tests/unit/` | `npx vitest run` |
| Statistical checks | `tests/stats/` | `npx vitest run tests/stats` |
| Card readability (Playwright) | `tests/e2e/card-readability.spec.ts` | see below |

## Card readability (E2E, Play screen)

Guards against the 2026-12-01 defect "Nobody can see the cards" (Dr. Lee, 2000×1125 dark).
Viewports: 2000×1125, 1440×900, 1280×720, 390×844 (mobile emulation), dark theme.
Scenarios (seeded, `?shoe=local&seed=N`): `deal` (seed 1), `deal-first-visit` (seed 1, intro left open),
`hit-3plus` (seed 7, hard 8, hit to 4 cards), `split` (seed 21, 8,8 vs 8).

| ID | Check | Pass condition |
|---|---|---|
| RC-00 | Deal button before the deal | fully in viewport; `elementFromPoint` at its center hits it |
| RC-01 | Card images loaded | every face-up card has an `<img>` with `naturalWidth > 0` |
| RC-02 | Card size | rendered width ≥ 120 px at ≥ 1280 wide, ≥ 60 px on phone |
| RC-03 | Overlap | each overlapped card keeps ≥ 50% of its width unobscured (bounding boxes of the later sibling cards in the same hand) |
| RC-04 | Corner index visible (pixel check) | ≥ 3% "ink" pixels in the top-left index area of each face-up on-screen card |
| RC-05 | Dealer label | fully in viewport, on top at its center, not intersecting the header |
| RC-06 | Action buttons | every button fully in viewport, on top at its center, not under the header |
| RC-07 | Header | no card, card back or shoe element intersects the sticky header |
| RC-08 | Surrender | not rendered when the rules disallow it (default rules: no surrender) |

How to run (no npm script or install needed; Playwright 1.63 browsers are preinstalled):

```bash
npm run build                                                       # or reuse an existing dist/
node tests/e2e/support/static-server.mjs --dir dist --port 4317 &   # SPA fallback; use when vite preview is busy
BASE_URL=http://localhost:4317 npx playwright test tests/e2e/card-readability.spec.ts --project=desktop-chromium
```

Without `BASE_URL`, `playwright.config.ts` starts or reuses its own server on port 4173.
`QA_RUN_LABEL=<label>` chooses the screenshot folder `docs/qa/reports/img/card-readability/<label>/` (default `latest`), which also gets one JSON result file per test.
Card images: deckofcardsapi.com is blocked in the sandbox, so the spec fulfills `**/deckofcardsapi.com/static/img/**` from the API's GitHub repo (the same files) and caches them in `playwright/.cache/card-images/` (gitignored).
All checks are soft assertions, so one run reports every failing check. Never loosen a threshold to make a run pass.
