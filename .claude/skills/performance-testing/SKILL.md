---
name: performance-testing
description: Measures Blackjack21 performance against its budgets, covering simulation throughput (100,000 hands in the Web Worker in under 10 seconds), UI responsiveness while a simulation runs, animation frame rate, and Lighthouse scores and Core Web Vitals on Deploy Previews, and reports pass or fail with evidence. Use when testing speed, after engine, simulation or bundle changes, before a release, or when the Lab or table feels slow.
---

# Performance testing

Owner: Vera (qa-verification). Budgets come from Morgan's success metrics and Harbor's hosting budgets (web-performance-hosting). Report format: `.claude/skills/e2e-testing/qa-report-template.md`.

## Budgets

| ID | Metric | Budget | Where |
|---|---|---|---|
| P-01 | 100,000 hands, basic strategy, default rules | ≤ 10 s wall clock in the browser worker | Deploy Preview, desktop-chromium |
| P-02 | 1,000,000 hands (verification runs) | completes; report time (no hard budget) | same |
| P-03 | UI responsiveness during a simulation run | a click handled within 100 ms; no long task > 200 ms on the main thread | Lab screen |
| P-04 | Animation fps | see motion-and-interaction-qa | Play screen |
| P-05 | Lighthouse mobile performance | ≥ 85; LCP ≤ 2.5 s; CLS ≤ 0.1 | Deploy Preview |
| P-06 | Engine microbenchmark | hands/sec recorded per commit; > 20% drop = regression | Node, `tests/stats/bench.ts` |

## How

P-01 / P-02: ask Nova/Dex to expose run timing (e.g. the worker's final message includes `elapsedMs`, or a `data-testid="sim-elapsed"` element). In Playwright, start the run and wait for completion with a generous timeout; read `elapsedMs`. Run 3 times; report the median.

P-03: during a run, record long tasks:
```ts
await page.evaluate(() => {
  (window as any).__long = [];
  new PerformanceObserver((l) => (window as any).__long.push(...l.getEntries().map((e) => e.duration)))
    .observe({ type: "longtask", buffered: true });
});
// start simulation, click a UI control and time the response, then:
const longTasks: number[] = await page.evaluate(() => (window as any).__long);
```
Any long task > 200 ms means work leaked onto the main thread. Owner: Dex (worker) or Nova (rendering progress too often; throttle progress messages to about 10 per second).

P-05: Lighthouse (see web-performance-hosting for the command). Run 3 times, report the median.

P-06: `npx vitest bench` or a plain Node script timing `simulate({ hands: 200_000, seed: 1 })`. Keep results in `docs/qa/reports/perf-history.md` (date, commit, hands/sec).

Measurement hygiene: same machine profile each time, nothing else running, warm-up run discarded. Note the environment in the report.

## Loop

```
Perf Progress:
- [ ] P-01 … P-06 measured (median of 3), environment noted
- [ ] Over budget → owner: Dex (engine/worker), Nova (UI/bundle), Harbor (hosting/caching), Lumen (heavy visual effect)
- [ ] Re-measure after fix; record before/after
```

## Handoff
Results → QA report "Performance" rows → Ace. Engine throughput trends → Dex.
