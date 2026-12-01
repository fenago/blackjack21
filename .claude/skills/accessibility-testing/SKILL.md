---
name: accessibility-testing
description: Audits Blackjack21 for WCAG 2.2 AA with automated axe scans in Playwright plus manual checks, covering keyboard-only play, screen-reader announcements of dealt cards and results, focus visibility, text contrast on glass surfaces, reduced motion, reduced transparency and forced colors. Use when testing accessibility, reviewing new UI or glass styling, checking contrast on blurred backgrounds, or before any release.
---

# Accessibility testing

Owner: Vera (qa-verification). Specs: `docs/ux/acceptance-criteria.md` (Juni), tokens in `docs/ui/` (Lumen). Report format: `.claude/skills/e2e-testing/qa-report-template.md`.

## Automated: axe in Playwright (`npm i -D @axe-core/playwright`)

```ts
import AxeBuilder from "@axe-core/playwright";
test("Play screen has no axe violations", async ({ page }) => {
  await page.goto("/?shoe=local&seed=7");
  await page.getByRole("button", { name: /deal/i }).click();          // scan with cards on the table
  const results = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])  // drop wcag22aa if the installed axe-core lacks it
    .analyze();
  expect(results.violations).toEqual([]);
  test.info().attach("axe-incomplete", { body: JSON.stringify(results.incomplete, null, 2), contentType: "application/json" });
});
```

Scan every state, not just page load: empty table, mid-hand, settled hand, coach hint open, Lab config, Lab running, Lab results, error banner, both themes.

**Glass pitfall:** axe usually can't compute contrast over `backdrop-filter` or gradient backgrounds and reports those as **incomplete**, not violations. Every incomplete `color-contrast` item must be checked by hand: screenshot the element over the busiest part of the background and measure. Text ≥ 4.5:1 (≥ 3:1 for large text and UI component boundaries).

## Manual / scripted checks

| ID | Check | How |
|---|---|---|
| A11Y-01 | Keyboard-only full hand: bet, deal, hit, double, split, stand, next round | Tab / Shift+Tab / Enter / Space only; script it in Playwright with `page.keyboard` |
| A11Y-02 | Focus always visible, never trapped, logical order | visual check in both themes, on glass |
| A11Y-03 | Dealt cards announced ("Player: King of Spades, total 17") | assert text of the `aria-live` region after each deal |
| A11Y-04 | Results announced (win/lose/push, amount) without stealing focus | same live region; polite, not assertive |
| A11Y-05 | Card images have alt text (rank + suit) | `getByRole("img", { name: /king of spades/i })` |
| A11Y-06 | Reduced motion | `test.use({ reducedMotion: "reduce" })` → no large movement; see motion-and-interaction-qa |
| A11Y-07 | Forced colors | `page.emulateMedia({ forcedColors: "active" })` → controls and card boundaries still visible |
| A11Y-08 | Reduced transparency fallback | Playwright may not emulate `prefers-reduced-transparency`. Use the app's fallback toggle/class if Lumen provided one, otherwise test in a browser that supports it |
| A11Y-09 | Tap targets ≥ 24×24 CSS px (WCAG 2.5.8), aim for 44×44 on mobile | measure bounding boxes of action buttons on mobile project |
| A11Y-10 | Zoom 200% / 320 px width reflow | no horizontal scroll, no clipped controls |
| A11Y-11 | Color not the only signal (suits, wins/losses, chart series) | review with a color-blindness simulator |

## Loop

```
A11y Progress:
- [ ] axe: 0 violations across all states × themes × desktop/mobile
- [ ] all axe incompletes reviewed and recorded (pass/fail each)
- [ ] A11Y-01 … A11Y-11
- [ ] Failures → owner (Nova: markup/ARIA/focus; Lumen: contrast/tokens; Juni: missing announcement spec) → re-run all
```

## Handoff
Results → QA report "A11y" rows → Ace. Contrast failures on glass go to Lumen with the measured ratio and a screenshot.
