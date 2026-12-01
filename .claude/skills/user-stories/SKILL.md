---
name: user-stories
description: Writes Blackjack21 user stories with testable Given/When/Then acceptance criteria in docs/product/stories/, linked to the backlog, rules spec and UX specs. Use when Morgan (product-owner) turns goals or requests into buildable work, when QA needs acceptance criteria, or when a story is too vague to build.
---

# User stories

One file per story: `docs/product/stories/<id>-<slug>.md`, e.g. `PLAY-03-split-pairs.md`. Prefixes: `PLAY-`, `LAB-`, `COACH-`, `OPS-`, `A11Y-`.

## Template

```markdown
# <ID>: <title>
_Priority: Must | Should | Could · Persona: <name> · Status: draft | ready | done_

**As** <persona>, **I want** <capability>, **so that** <benefit tied to experimenting with techniques>.

## Acceptance criteria
1. **Given** <state> **When** <action> **Then** <observable result>
2. …

## Rules / specs
- Blackjack rules: docs/strategy/rules-spec.md#<section>   (Vance owns correctness)
- UX flow / micro-interactions: docs/ux/<file>.md           (Juni)
- Non-functional: <performance, a11y, reduced motion>

## Out of scope for this story
- …
```

## Quality bar (INVEST + testable)

- Independent, small (fits one Dex or Nova brief), valuable to Dr. Lee.
- Every criterion is observable by Vera: a value, a state, a time, a visible element. No "works well", "looks nice".
- Blackjack outcomes reference the rules spec instead of restating rules (single source of truth).
- Include at least one edge case (e.g. dealer blackjack with peek, split aces, shoe hits cut card, API unavailable).

## Example

```markdown
# LAB-02: Compare two strategies
**As** the Curious Strategist, **I want** to run basic strategy and Hi-Lo side by side on the same seeded shoe, **so that** I can see whether counting changes my results.

1. **Given** I select Basic Strategy and Hi-Lo (1–8 spread) with seed 42 and 100,000 hands
   **When** I press Run
   **Then** both runs use the identical card sequence and finish with EV/hand, SD and 95% CI shown for each.
2. **Given** a run is in progress **When** I look at the Lab **Then** progress updates at least every second and the UI stays responsive.
3. **Given** the same settings and seed **When** I run again **Then** the results are identical.
```

Handoff: ready stories → backlog (prioritization) → Ace; acceptance criteria → Vera.
