---
name: team-topology
description: Decides when to merge, split, add or retire Blackjack21 agents, and keeps the org chart, routing table and role docs consistent after a change. Use when Quill (meta-agent) sees repeated handoff friction, overloaded or idle agents, ownership disputes, or when Dr. Lee asks to add or remove a role.
---

# Team topology

## Current team (11)

Ace (orchestrator), Quill (meta-agent), Morgan (product-owner), Vance (blackjack-strategist), Juni (ux-cx-designer), Lumen (ui-designer), Kai (solution-architect), Dex (game-engine-developer), Nova (frontend-developer), Harbor (netlify-engineer), Vera (qa-verification). One level of delegation: Ace → specialists.

## Signals

| Signal | Consider |
|---|---|
| Two agents keep handing the same artifact back and forth | Merge, or move ownership to one |
| An agent's skills list > ~15 or briefs keep timing out | Split by deliverable |
| An agent is never routed to for several plans | Retire or merge |
| Ownership disputes resolved ad hoc by Ace | Write a tie-breaker in agent-routing |
| A recurring task has no owner | Add a skill to an existing agent before adding an agent |

Prefer **adding a skill** over **adding an agent**. A new agent costs a context hop and a handoff every time.

## Known options (from the role docs)

- Merge Dex + Nova → "Full-Stack Developer" for a smaller team.
- Ace absorbs Morgan's scope work.
- Later roles (only on Dr. Lee's request): Compliance / Responsible-Gaming Reviewer.

## Change checklist (all must be updated together)

```
- [ ] Dr. Lee approved (topology changes are escalated decisions)
- [ ] docs/agents/README.md (table + org chart) and NN-*.md role docs
- [ ] .claude/agents/<slug>.md created/removed
- [ ] Ace's Agent(...) allowlist in .claude/agents/orchestrator.md
- [ ] agent-routing skill table
- [ ] knowledge/<slug>/ created or archived
- [ ] docs/agents/skills-catalog.md regenerated
- [ ] python3 scripts/validate_team.py
- [ ] docs/agents/CHANGELOG.md
```
