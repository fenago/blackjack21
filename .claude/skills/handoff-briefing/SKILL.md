---
name: handoff-briefing
description: Writes complete, self-contained task briefs for Blackjack21 agents using a strict template (goal, inputs with file paths, constraints, deliverable path, definition of done, who's next). Use when Ace (orchestrator) delegates any task with the Agent tool, or when any agent hands work to another agent.
---

# Handoff briefing

A delegated agent starts with **no conversation history**. The brief is the only context it gets beyond CLAUDE.md, its skills, knowledge folder and memory. A vague brief produces confident wrong work.

## Template (use exactly these headings)

```markdown
# Brief for <Persona> (<slug>): <task title>

## Goal
<One or two sentences: the outcome and why it matters to Dr. Lee.>

## Context and inputs
- Read first: <paths, e.g. docs/product/stories/play-hand.md, docs/architecture/interfaces.md>
- Relevant decisions: <D-nnn or ADR-nnnn, or "none">
- Already ruled out / known: <so the agent doesn't redo it>

## Constraints
- <scope limits: what NOT to change>
- <stack / interface / token constraints>
- <Netlify only; educational use, no real money>

## Deliverable
- Path(s): <exact file paths to create or edit>
- Format: <template/skill to follow, e.g. "user-stories template">

## Definition of done
- [ ] <testable criterion>
- [ ] <testable criterion>
- [ ] Reply with: summary, paths changed, open questions, anything you're unsure about

## Next
<Who receives this and what they will do with it, e.g. "Nova builds the screen from your spec">
```

## Quality check before sending

- Could a new teammate do this with no other context? If not, add the missing path or fact.
- Every input is a real path that exists (or is produced by an earlier task named in the brief).
- Definition of done is checkable, not "looks good".
- Scope is narrow: one deliverable, one owner.
- No hypothesis presented as fact. If you suspect a cause, say "suspected" so the agent checks it.

## Receiving a handoff (all agents)

Reply in this order: **Result** (one line) → **Paths changed** → **Open questions / decisions needed** → **Unsure about**. Keep it short; details live in the files.
