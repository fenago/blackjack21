---
name: task-decomposition
description: Breaks a request from Dr. Lee into dependency-ordered tasks for the Blackjack21 agent team, marking which can run in parallel and which agent owns each. Use when Ace (orchestrator) receives any new request, feature, bug or multi-step goal that needs more than one agent or more than one step.
---

# Task decomposition

Turn one request into a small, ordered plan that specialists can execute independently.

## Checklist

```
Decomposition progress:
- [ ] 1. Restate the goal in one sentence; confirm it fits docs/product/brief.md scope
- [ ] 2. List deliverables (files/paths), not activities
- [ ] 3. One task per deliverable, one owner per task (see agent-routing)
- [ ] 4. Mark dependencies (blocked-by) and parallel groups
- [ ] 5. Flag Dr. Lee decisions (see decision-escalation) before work that depends on them
- [ ] 6. Write the plan into docs/status.md
```

## Rules

- **A task = one owner + one deliverable path + a definition of done.** If a task needs two owners, split it.
- **Specs before code.** The standard dependency chain is:
  1. Morgan (scope, stories) →
  2. in parallel: Vance (rules/strategy spec), Juni (flows, micro-interactions), Kai (interfaces) →
  3. Lumen (visual system, component manifest) →
  4. in parallel: Dex (engine), Nova (UI) →
  5. Vera (QA) → Harbor (Deploy Preview) → Dr. Lee approval → Harbor (production)
- Skip steps that the request does not touch (a copy tweak does not need Vance).
- Keep tasks small enough to finish in one delegation. If a brief needs more than ~10 acceptance criteria, split it.
- Never let a developer task start before the interface or spec it builds against exists on disk.
- Anything outside scope → note it as a backlog suggestion for Morgan, do not plan it.

## Plan template (paste into docs/status.md)

```markdown
## Plan: <request title>  (requested <date>)
Goal: <one sentence>

| # | Task | Owner | Deliverable | Blocked by | Parallel group | Status |
|---|------|-------|-------------|------------|----------------|--------|
| 1 | Write stories for X | morgan / product-owner | docs/product/stories/x.md | — | A | todo |
| 2 | Rules spec for X | vance / blackjack-strategist | docs/strategy/rules-spec.md | 1 | B | todo |
| 3 | Flow + micro-interactions | juni / ux-cx-designer | docs/ux/x-flow.md | 1 | B | todo |

Decisions needed from Dr. Lee: <none | link to docs/decisions-needed.md#...>
```

## Example

Request: "Add a Hi-Lo counting toggle to the Play screen."
1. Morgan: story + acceptance criteria → `docs/product/stories/hilo-toggle.md`
2. Vance: Hi-Lo tags + true-count definition → `docs/strategy/rules-spec.md` (counting section) — parallel with 3
3. Juni: toggle behavior + count-display micro-interaction → `docs/ux/hilo-toggle.md`
4. Lumen: visual spec for the count badge → `docs/ui/motion-specs.md`
5. Dex: `src/engine/count.ts` + tests (blocked by 2)
6. Nova: toggle + badge in `src/ui/` (blocked by 3, 4, 5)
7. Vera: QA report → `docs/qa/hilo-toggle.md`
8. Harbor: Deploy Preview link

Handoff: the plan goes to agent-routing (who) and handoff-briefing (how to brief each owner).
