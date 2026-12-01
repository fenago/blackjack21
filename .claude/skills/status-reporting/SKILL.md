---
name: status-reporting
description: Keeps docs/status.md current and writes short plain-English progress replies to Dr. Lee (done, in progress, blocked, needs your decision). Use when Ace (orchestrator) finishes a delegation round, when Dr. Lee asks "where are we" or "what's the status", or at the end of any multi-step task.
---

# Status reporting

Two outputs: the **status board** (file, detailed) and the **reply** (chat, short). Dr. Lee reads the reply; agents read the board.

## Status board: docs/status.md

Overwrite the "Current" section each time; append to "Log".

```markdown
# Blackjack21 status
_Last updated: <date> by Ace_

## Current
**Goal:** <active goal>
**Phase:** <specs | build | QA | preview | done>

| Task | Owner | Status | Deliverable | Notes |
|---|---|---|---|---|
| Rules spec | Vance | done | docs/strategy/rules-spec.md | default rule set |
| Engine | Dex | in progress | src/engine/ | 42/50 tests pass |
| Glass tokens | Lumen | blocked | docs/ui/tokens.md | waiting on brand color decision |

**Decisions needed:** see docs/decisions-needed.md (<n> open)
**Preview:** <Deploy Preview URL or "not yet">

## Log
- <date>: <one line per completed task or decision>
```

Status values: `todo`, `in progress`, `blocked`, `in QA`, `done`. Use nothing else.

## Reply to Dr. Lee

Plain English, no jargon, no file dumps. Lead with the outcome.

```
<One-sentence headline: what's done or what changed.>

Done:
- <result, in user terms>
In progress:
- <who is doing what>
Blocked / needs you:
- <decision, with my recommendation>  (or "Nothing")

Next: <what happens next, or what you can try now, e.g. the preview link>
```

## Rules

- Only report something as done if its deliverable exists and, for code, Vera has passed it. Otherwise say "built, not yet verified".
- Report failures plainly with the reason; never soften a failed test into "mostly working".
- Use persona names (Vance, Nova…) with Dr. Lee; use slugs only in files and Agent calls.
- Keep the reply under ~15 lines. Link to docs/status.md for detail.
