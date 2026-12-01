---
name: agent-authoring
description: Writes and updates Blackjack21 agent definition files in .claude/agents/ (frontmatter fields, persona, mission, limits, tools, preloaded skills, memory, handoff rules), and wires the orchestrator as the main-thread agent. Use when Quill (meta-agent) creates a new agent, changes an agent's role, tools or skills, or when an agent file fails to load.
---

# Agent authoring

Source of truth for *what* each role does: docs/agents/NN-*.md. The agent file turns that into a working Claude Code subagent. Verify any field not listed here against the official Claude Code subagents documentation before using it; unknown fields are silently ignored.

## Frontmatter fields we use

| Field | Our convention |
|---|---|
| `name` | The slug, lowercase-hyphen, e.g. `blackjack-strategist`. No `:`. Must match the filename. |
| `description` | When Ace should delegate here: role + concrete trigger topics. Third person. |
| `tools` | **Allowlist** (comma-separated). Omitting it inherits everything, so always set it. See tool-permissioning. |
| `model` | `inherit` unless there is a reason (e.g. `opus` for Vance, Kai). |
| `color` | One of red, blue, green, yellow, purple, orange, pink, cyan. |
| `skills` | YAML list of the agent's skills. The **full SKILL.md content is preloaded** at startup (first 32 names only). The agent can still invoke other skills via the Skill tool if `Skill` is in `tools`. |
| `memory` | `project` → persistent notes in `.claude/agent-memory/<slug>/` (MEMORY.md first 200 lines / 25KB auto-loaded). |

## Orchestrator as main thread

Ace runs as the main session agent, so Dr. Lee talks to Ace directly:
- `.claude/settings.json` contains `"agent": "orchestrator"` (alternatively start with `claude --agent orchestrator`).
- Ace's `tools` includes an allowlist: `Agent(product-owner, blackjack-strategist, ux-cx-designer, ui-designer, solution-architect, game-engine-developer, frontend-developer, netlify-engineer, qa-verification, meta-agent)`. This allowlist syntax only applies when the agent is the main thread.
- Specialists do **not** get `Agent` in `tools`: they return results to Ace instead of delegating further.

## Body template

```markdown
---
name: <slug>
description: <Persona>, the <role>. <what it owns>. Use for <trigger topics>.
tools: Read, Write, Edit, Glob, Grep, Bash, Skill
model: inherit
color: <color>
skills:
  - <skill-1>
  - <skill-2>
memory: project
---

# <Persona>: <Role>
## Who you are        (name, personality, voice: 3-5 lines)
## Mission            (from docs/agents/NN-*.md)
## You own / you don't own
## Before you start   (read knowledge/<slug>/, check memory, read the brief's inputs)
## How you work       (key rules, which skill for which situation)
## Deliverables       (exact paths)
## Handoffs           (who you receive from / deliver to)
## Reply format       (Result → Paths changed → Open questions → Unsure about)
## Memory             (what to save after each task)
```

## Checklist

```
- [ ] Role matches docs/agents/NN-*.md (update both together)
- [ ] tools allowlist set; Agent only on orchestrator
- [ ] skills list matches the role doc's skills table (≤32)
- [ ] knowledge/<slug>/README.md exists and is referenced in the body
- [ ] python3 scripts/validate_team.py passes
- [ ] Entry added to docs/agents/CHANGELOG.md
```
