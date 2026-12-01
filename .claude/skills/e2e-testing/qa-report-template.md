# QA Report Template

Save as `docs/qa/reports/YYYY-MM-DD-<scope>.md` (e.g. `2026-12-01-release-play-screen.md`). Every Vera skill reports in this format. Fill every row. "Not run" is allowed only with a reason.

```markdown
# QA Report — <scope>

- **Date:** YYYY-MM-DD
- **Build under test:** <Deploy Preview URL> · deploy ID <id> · commit <sha>
- **Requested by:** Ace (for <story / release>)
- **Verdict:** PASS | FAIL | PASS WITH WAIVERS
- **Summary (2–3 sentences, plain English for Dr. Lee):**

## Results

| # | Area | Check | Source of truth | Result | Evidence |
|---|------|-------|-----------------|--------|----------|
| 1 | Unit | Engine suite (N tests) | tests/unit | PASS | `npm run test:unit` output, 0 failures |
| 2 | Strategy | Chart cells match JSON (N/N) | data/strategy/basic-6d-s17-das.json | PASS | strategy-validation diff: 0 mismatches |
| 3 | Stats | Basic-strategy EV vs benchmark | docs/strategy/benchmarks.md | PASS | EV −0.42% ± 0.23% (n=1,000,000, seed 1–10) |
| 4 | E2E | Play a full hand (desktop/mobile) | docs/ux/acceptance-criteria.md AC-PLAY-01 | FAIL | trace: tests/e2e/…/trace.zip, screenshot |
| 5 | A11y | axe WCAG AA, Play + Lab | WCAG 2.2 AA | PASS | 0 violations; 2 incomplete reviewed manually |
| … | | | | | |

Result values: PASS · FAIL · BLOCKED (couldn't run; say why) · NOT RUN (out of scope; say why) · WAIVED (Dr. Lee accepted via Ace; link).

## Failures (one block per FAIL)

### F1 — <short title>
- **Severity:** Critical (wrong money/odds, crash, data loss) | Major (AC not met, a11y blocker) | Minor (cosmetic)
- **Owner:** <Dex | Nova | Lumen | Juni | Harbor | Vance | Kai>
- **Steps to reproduce:** 1. … 2. … (include seed / ?seed= URL if relevant)
- **Expected (cite source):** …
- **Actual:** …
- **Evidence:** screenshot / trace / log / numbers
- **Retest:** pending | PASS on <date>

## Not covered / risks
- …

## Sign-off
Vera (qa-verification). Release gate: PASS requires zero open Critical/Major failures.
```

Ownership rules: wrong odds, rules or strategy logic → Dex (Vance if the spec itself is wrong). Visual or motion mismatches → Nova (Lumen if the spec is wrong). Flow or AC gaps → Juni. Headers, deploys or functions → Harbor. Interface disagreements → Kai.
