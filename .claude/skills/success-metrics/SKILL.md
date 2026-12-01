---
name: success-metrics
description: Defines measurable success criteria for the Blackjack21 POC (correctness, usability, performance, delivery) with targets and how each is measured. Use when Morgan (product-owner) writes the brief, when Vera needs pass/fail thresholds, or when Dr. Lee asks "how do we know it works".
---

# Success metrics

Every metric has a **target**, a **measurement method** and an **owner who measures it** (usually Vera). Put the table in docs/product/brief.md.

## Proposed POC metrics (proposal pending Dr. Lee approval)

| Area | Metric | Target | Measured by |
|---|---|---|---|
| Correctness | Basic-strategy house edge, default rules, large seeded sim | Within Vance's tolerance of his benchmark in docs/strategy/benchmarks.md | Vera, statistical-verification |
| Correctness | Strategy chart in code = Vance's JSON | 100% of cells match | Vera, strategy-validation |
| Correctness | Engine edge-case suite | 100% pass | Vera, unit-testing |
| Repeatability | Same settings + seed → same result | Identical | Vera |
| Performance | 100k-hand simulation in the browser | ≤ 10 s on a typical laptop | Vera, performance-testing |
| Performance | UI during sim | Stays responsive (no long main-thread blocks) | Vera |
| Usability | Play one complete hand | ≤ 3 taps after betting; first-time user needs no help | Juni + Vera walkthrough |
| Usability | Compare two strategies | Done in < 1 minute by a first-time user | Juni walkthrough |
| Accessibility | WCAG 2.2 AA automated scan | 0 serious/critical issues | Vera, accessibility-testing |
| Accessibility | Reduced motion | All animations have a reduced alternative | Vera |
| Delivery | Every change | Gets a Netlify Deploy Preview | Harbor |
| Resilience | Deck of Cards API down | Play continues on LocalShoe with a notice | Vera, api-failure-testing |

## Rules

- Vance sets the house-edge benchmark and tolerance; Morgan does not invent blackjack numbers.
- Prefer few, sharp metrics. If a metric can't be measured by an agent, rewrite it until it can.
- A metric change after approval is a decision for Dr. Lee.

Handoff: metrics → brief (scope-definition) and Vera's QA plan.
