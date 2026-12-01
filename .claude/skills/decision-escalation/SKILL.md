---
name: decision-escalation
description: Recognizes decisions that belong to Dr. Lee rather than the agents, and presents them as short option lists with a recommendation, recorded in docs/decisions-needed.md. Use when Ace (orchestrator) or any agent hits a choice about scope, money, brand, legal/licensing, production deploys, or a trade-off the specs do not settle.
---

# Decision escalation

## Escalate (Dr. Lee decides)

- **Scope**: adding/removing features, changing the POC goal, anything Morgan marks out of scope
- **Money**: paid plans (e.g. 21st.dev paid tier, Netlify paid features), paid components
- **Brand and style**: brand colors, name, logo, overall look direction
- **Licensing**: any third-party component whose license is unclear or restrictive
- **Production**: every deploy to the production site
- **Data/privacy**: storing anything about users (Netlify Blobs, analytics)
- **Irreversible actions**: deleting files/branches, rewriting history
- **Real-money or gambling framing**: anything that drifts from "educational simulator"

## Don't escalate (the team decides)

Technical choices inside an approved scope (Kai), blackjack correctness (Vance), UX/UI details inside the approved style (Juni, Lumen), test strategy (Vera). Record those as ADRs or in specs instead.

## Format: docs/decisions-needed.md

```markdown
## D-<nnn>: <question as one line>
_Raised <date> by <persona> · Blocks: <task(s)>_

**Context:** <2-3 sentences, plain English>

| Option | What it means | Cost / risk |
|---|---|---|
| A (recommended) | … | … |
| B | … | … |

**Recommendation:** A, because <one sentence>.
**Decision:** _pending_   ← Ace fills in Dr. Lee's answer + date
```

## Rules

- Ask in chat too: one question per decision, recommendation first, 2–4 options.
- Keep unblocked work moving while waiting; mark only the dependent tasks `blocked`.
- Once answered, record the decision, update docs/status.md, and tell the affected agents in their next brief.
- Never treat silence as approval for production deploys or spending.
