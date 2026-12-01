---
name: agent-evaluation
description: Scores Blackjack21 agent outputs against their definition of done with a fixed rubric and runs three-scenario evaluations to find weak spots in agents or skills. Use when Quill (meta-agent) reviews an agent after a task, when an agent's output was rejected by QA or Dr. Lee, or before and after changing an agent or skill.
---

# Agent evaluation

## Rubric (score each 0-2; pass = no 0s and total ≥ 10/14)

| Criterion | 0 | 1 | 2 |
|---|---|---|---|
| Correctness | wrong facts/code | minor errors | correct, verified |
| Brief compliance | ignored constraints | partial | every DoD item met |
| Deliverable location/format | wrong path or format | right path, loose format | exact path + template |
| Scope discipline | changed things it shouldn't | small drift | stayed in scope |
| Use of skills/knowledge | ignored them | partial | applied the right skill |
| Handoff quality | no summary | summary, missing questions | Result → Paths → Questions → Unsure |
| Persona and voice | off-character / verbose | ok | in character, concise |

## Eval scenario format (3 per agent or skill)

Store in `knowledge/meta-agent/evals/<slug>.json`:

```json
[
  {
    "agent": "blackjack-strategist",
    "skills": ["basic-strategy-tables"],
    "query": "Give the correct action for soft 18 vs dealer 9 under the default rule set and explain.",
    "files": ["docs/strategy/rules-spec.md"],
    "expected_behavior": [
      "Answers Hit for A,7 vs 9 under 6-deck S17 DAS",
      "Cites the chart in data/strategy/ rather than memory",
      "Replies in the Result -> Paths -> Questions -> Unsure format"
    ]
  }
]
```

Cover: one routine task, one edge case, one task that should be **refused or rerouted** (out of scope).

## Process

```
- [ ] 1. Collect the brief, the output and any QA findings
- [ ] 2. Score with the rubric; quote evidence for every 0 or 1
- [ ] 3. Classify the root cause: brief (Ace), agent prompt, skill content, missing knowledge, tool permissions
- [ ] 4. Hand the fix to prompt-refinement / skill-authoring / knowledge-sync / tool-permissioning
- [ ] 5. Re-run the 3 scenarios after the fix; record before/after in docs/agents/CHANGELOG.md
```

Handoff: findings about briefs go to Ace; everything else Quill fixes.
