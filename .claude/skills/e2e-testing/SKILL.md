---
name: e2e-testing
description: Writes and runs Playwright end-to-end tests for Blackjack21's Play and Strategy Lab screens against a Deploy Preview or a local build, on desktop and mobile Chromium and WebKit, with seeded shoes for deterministic hands, and owns the shared QA report template and the release gate. Use when testing user flows end to end, verifying acceptance criteria on a Deploy Preview, writing tests in tests/e2e/, or producing a release QA report.
---

# End-to-end testing (Playwright)

Owner: Vera (qa-verification). Acceptance criteria come from `docs/ux/acceptance-criteria.md` (Juni) and Morgan's user stories. **QA report format for every Vera skill: [qa-report-template.md](qa-report-template.md).**

## Determinism contract (ask Kai/Nova to build it if missing)
E2E tests need a test hook: `?shoe=local&seed=<n>` makes the Play screen deal from a seeded LocalShoe. The same seed always gives the same cards. Never assert on random API deals. Use API mode only in the api-failure-testing suite (mocked with `page.route`).

## Config essentials (`playwright.config.ts`)

```ts
import { defineConfig, devices } from "@playwright/test";
export default defineConfig({
  testDir: "tests/e2e",
  use: {
    baseURL: process.env.BASE_URL ?? "http://localhost:4173",  // BASE_URL = Deploy Preview URL
    trace: "on-first-retry",
  },
  retries: process.env.CI ? 1 : 0,
  projects: [
    { name: "desktop-chromium", use: { ...devices["Desktop Chrome"] } },
    { name: "mobile-chromium", use: { ...devices["Pixel 7"] } },
    { name: "desktop-webkit", use: { ...devices["Desktop Safari"] } }, // backdrop-filter rendering differs
  ],
  webServer: process.env.BASE_URL ? undefined : { command: "npm run build && npm run preview", url: "http://localhost:4173" },
});
```

Use role-based locators (`getByRole("button", { name: "Hit" })`). If a control has no accessible name, that's an accessibility bug: report it, don't fall back to CSS selectors.

## Critical flows (minimum suite)

| ID | Flow | Key assertions |
|---|---|---|
| E2E-01 | Load app | disclaimer "educational simulator / no real money" visible; no console errors |
| E2E-02 | Bet → deal → stand → settle (seeded) | totals shown match engine; bankroll changes by expected amount |
| E2E-03 | Double down (seed with hard 11) | one card dealt, bet doubled, actions disabled after |
| E2E-04 | Split pair (seed with 8,8) | two hands played in order; DAS respected |
| E2E-05 | Player blackjack | pays 3:2 (default rules) |
| E2E-06 | Coach mode | wrong move shows hint; correct move shows none |
| E2E-07 | Reshuffle at cut card | shoe indicator resets; play continues |
| E2E-08 | Lab: configure → run → compare | progress shown; results for each strategy; UI stays responsive |
| E2E-09 | Deep link /lab reload | SPA fallback works (200, app renders) |
| E2E-10 | Keyboard-only hand | see accessibility-testing |

## Run

```bash
npx playwright test                              # local preview build
BASE_URL="https://deploy-preview-12--<site>.netlify.app" npx playwright test
npx playwright show-report
```

## Release gate

```
Release QA Progress:
- [ ] unit-testing suite green
- [ ] strategy-validation: 0 mismatches
- [ ] statistical-verification: PASS
- [ ] e2e suite green on all projects against the Deploy Preview
- [ ] api-failure-testing green
- [ ] accessibility-testing: 0 axe violations, incompletes reviewed
- [ ] motion-and-interaction-qa, visual-regression, performance-testing per scope
- [ ] Report written from qa-report-template.md → docs/qa/reports/
```

A failure means: file it in the report with an owner, wait for the fix and a new preview, then re-run the **whole** gate, not just the failed test.

## Handoff
QA report → Ace (who takes it to Dr. Lee). Each failure → its owner agent, named in the report.
