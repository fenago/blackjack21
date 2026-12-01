---
name: knowledge-sync
description: Routes project knowledge (API research, specs, decisions, Dr. Lee's preferences, documents Dr. Lee adds) into the right agent knowledge folder, agent memory or skill, and keeps them from going stale or contradicting each other. Use when Quill (meta-agent) is told new facts, when Dr. Lee drops files into knowledge/, when a decision or ADR changes something agents rely on, or when an agent cites outdated information.
---

# Knowledge sync

## Where knowledge lives

| Kind | Location | Loaded how |
|---|---|---|
| Shared truths for everyone (stack, conventions, team) | CLAUDE.md | Every agent, every session |
| Role-specific reference Dr. Lee curates | knowledge/<slug>/ | Agent reads it at task start (its prompt says so) |
| Facts an agent learned while working | .claude/agent-memory/<slug>/MEMORY.md | Auto-loaded (first 200 lines / 25KB) |
| Reusable procedures, templates, tables | .claude/skills/<name>/ | Preloaded via `skills:` or invoked |
| Project deliverables (specs, ADRs) | docs/** and data/** | Referenced by path in briefs |

Rule of thumb: **procedure → skill; fact for one role → knowledge folder; fact for everyone → CLAUDE.md; decision → ADR or docs/decisions-needed.md.**

## When Dr. Lee adds files to knowledge/<slug>/

```
- [ ] 1. Read the new file(s)
- [ ] 2. Add a one-line entry to knowledge/<slug>/README.md index (file, what it is, when to use)
- [ ] 3. If it contradicts a skill, spec or CLAUDE.md: flag to Ace as a decision; don't silently override
- [ ] 4. If other roles need it too, link it from their README.md (don't copy)
- [ ] 5. If it changes a repeatable procedure, update the skill (skill-authoring)
- [ ] 6. Log in docs/agents/CHANGELOG.md
```

## Staleness sweep

- Grep for facts that changed (e.g. a renamed path, a new rule default) across CLAUDE.md, skills and knowledge folders; fix all copies or replace copies with a link.
- Prune agent MEMORY.md files that exceed the load limit; move durable items into the knowledge folder.
- One source per fact. Everywhere else links to it.

Key existing sources: docs/deck-of-cards-api.md, docs/blackjack-integration-notes.md (API research); docs/agents/ (role definitions).
