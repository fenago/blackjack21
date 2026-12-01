---
name: visual-regression
description: Guards Blackjack21's Apple-style glass UI against unintended visual changes using Playwright screenshot comparisons of key screens and states in light and dark themes, on desktop and mobile, Chromium and WebKit, with seeded deals and frozen animations. Use when UI, tokens, glass styling or third-party components change, when updating screenshot baselines, or when someone reports that something looks different.
---

# Visual regression

Owner: Vera (qa-verification). Design approval of new baselines: Lumen (ui-designer). Report format: `.claude/skills/e2e-testing/qa-report-template.md`.

## Rules
- Deterministic pages only: `?shoe=local&seed=<n>`. Mask anything time- or random-based (timers, live EV counters while running).
- `toHaveScreenshot` disables CSS animations by default. Also wait for fonts and card images: `await page.waitForLoadState("networkidle")`.
- Baselines depend on OS, browser and fonts. Generate and compare them in the **same environment** (the CI/container Linux image), never on a laptop.
- Keep separate baselines per project (desktop-chromium, mobile-chromium, desktop-webkit). WebKit renders `backdrop-filter` differently, which is expected.
- **Never** run `--update-snapshots` to make a failure go away. New baselines need Lumen's approval that the new look is intended.

## Baseline set

| Name | State |
|---|---|
| play-empty-{light,dark} | table, no bet |
| play-midhand-{light,dark} | seeded deal, player to act, coach hint visible |
| play-settled-win-{dark} | win state after celebration has settled |
| lab-config-{dark} | strategy picker and rules form |
| lab-results-{light,dark} | finished comparison, charts rendered |
| error-banner-{dark} | API fallback banner (AF-05) |

```ts
test("play mid-hand dark", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "dark" });
  await page.goto("/?shoe=local&seed=42");
  await page.getByRole("button", { name: /deal/i }).click();
  await expect(page).toHaveScreenshot("play-midhand-dark.png", {
    fullPage: true,
    maxDiffPixelRatio: 0.01,   // blur edges are noisy; tighten if stable
    mask: [page.getByTestId("live-ev")],
  });
});
```

## Loop

```
Visual Progress:
- [ ] All baselines exist for every project
- [ ] npx playwright test tests/e2e/visual → review diffs in the HTML report
- [ ] Each diff classified: regression (→ Nova) | intended (→ Lumen approves → update that one baseline) | flaky (→ fix determinism, not threshold)
- [ ] Record approved baseline updates (who, why) in the QA report
```

## Handoff
Regressions → Nova with the diff image. Intended changes → Lumen for approval. Summary → QA report "Visual" rows → Ace.
