---
name: tool-permissioning
description: Chooses the least-privilege tools allowlist for each Blackjack21 agent and keeps the orchestrator's Agent allowlist correct. Use when Quill (meta-agent) creates or edits an agent, when an agent fails because a tool is missing, or when an agent did something its role should not allow.
---

# Tool permissioning

`tools` in agent frontmatter is an **allowlist**; omitting it inherits every tool, so always set it. Adding `memory: project` automatically enables Read, Write and Edit for the memory directory.

## Baseline per agent

| Agent | Tools |
|---|---|
| orchestrator (Ace) | `Agent(<all 10 specialist slugs>), Read, Write, Edit, Glob, Grep, Bash, Skill, TodoWrite` |
| meta-agent (Quill) | Read, Write, Edit, Glob, Grep, Bash, Skill |
| product-owner (Morgan) | Read, Write, Edit, Glob, Grep, Skill |
| blackjack-strategist (Vance) | Read, Write, Edit, Glob, Grep, Bash, Skill, WebSearch, WebFetch |
| ux-cx-designer (Juni) | Read, Write, Edit, Glob, Grep, Skill, WebSearch, WebFetch |
| ui-designer (Lumen) | Read, Write, Edit, Glob, Grep, Bash, Skill, WebSearch, WebFetch |
| solution-architect (Kai) | Read, Write, Edit, Glob, Grep, Bash, Skill, WebSearch, WebFetch |
| game-engine-developer (Dex) | Read, Write, Edit, Glob, Grep, Bash, Skill |
| frontend-developer (Nova) | Read, Write, Edit, Glob, Grep, Bash, Skill, WebFetch |
| netlify-engineer (Harbor) | Read, Write, Edit, Glob, Grep, Bash, Skill, WebFetch |
| qa-verification (Vera) | Read, Write, Edit, Glob, Grep, Bash, Skill |

Rationale: Bash is for agents that run builds, tests, scripts or the Netlify CLI (Vance uses it to run strategy checks). Web tools are for agents that must verify third-party facts (21st.dev, React Bits, Netlify docs, published benchmarks). Only Ace has `Agent`.

## Rules

- `Agent(slug, …)` parentheses allowlists only work for the main-thread agent (Ace). In other agents, listing `Agent` would let them spawn subagents, which we don't want.
- Vera writes tests and reports but must not edit product code in src/; enforce this in her prompt (Edit is needed for tests/ and docs/qa/).
- If a tool name in `tools` doesn't resolve, the agent may fail to launch: check spelling against the Claude Code tools reference.
- MCP tools: add only when a task needs them, using the fully qualified name.

## Change process

Problem → minimal change → `python3 scripts/validate_team.py` → note in docs/agents/CHANGELOG.md.
