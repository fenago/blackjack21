---
name: prompt-refinement
description: Tightens Blackjack21 agent system prompts (.claude/agents/*.md bodies) based on observed failures, with minimal, versioned, tested edits. Use when Quill (meta-agent) has an evaluation showing an agent repeatedly misbehaves - ignores a rule, drifts out of scope, uses the wrong format, or forgets to read its knowledge folder.
---

# Prompt refinement

## Principles

- **Fix the cause, not the symptom.** Decide first whether the failure belongs in the agent prompt, a skill, the knowledge folder, the brief, or tool permissions (agent-evaluation step 3). Only behavior/identity rules go in the agent prompt.
- **Smallest edit that works.** One failure → one targeted change. Don't rewrite whole prompts.
- **Be specific, give the reason.** "Always read data/strategy/*.json before answering strategy questions, because memory-based charts have been wrong" beats "be accurate".
- **Prominence matters.** If a rule exists but is ignored, move it into "Before you start" or "How you work", make it a checklist item, or use MUST for genuinely hard rules (sparingly).
- **Show, don't describe** formats: include a short example of the expected reply.
- **Remove contradictions** between the agent prompt, CLAUDE.md and skills; CLAUDE.md is shared ground truth.

## Loop

```
- [ ] 1. Write down the failure with a quoted example
- [ ] 2. Draft the minimal edit
- [ ] 3. Re-run the agent's 3 eval scenarios (knowledge/meta-agent/evals/<slug>.json)
- [ ] 4. Pass → keep; regress → revert and try another edit
- [ ] 5. python3 scripts/validate_team.py
- [ ] 6. Log in docs/agents/CHANGELOG.md
```

## Changelog entry

```markdown
## <date>: <slug>
- Problem: <observed failure, quoted>
- Change: <file + what changed>
- Result: <eval scores before → after>
```
