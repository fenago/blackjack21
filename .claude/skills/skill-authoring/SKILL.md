---
name: skill-authoring
description: Writes and revises Blackjack21 Agent Skills (SKILL.md files under .claude/skills plus reference files) following the Agent Skills authoring best practices - naming, descriptions, progressive disclosure, templates, feedback loops and evaluations. Use when Quill (meta-agent) creates a new skill, packages repeated know-how, splits a long skill, or fixes a skill that does not trigger or is ignored.
---

# Skill authoring

## Hard rules (validation fails otherwise)

- Directory = `.claude/skills/<name>/`, main file `SKILL.md` with YAML frontmatter as the first line.
- `name`: ≤64 chars, lowercase letters, digits, hyphens only; no XML tags; must not contain reserved words "anthropic" or "claude". Equals the directory name.
- `description`: non-empty, ≤1024 chars, no XML tags. Third person. States **what it does** and **when to use it** with concrete trigger terms (the description is how Claude picks among 100+ skills).
- Body under 500 lines (we aim for 40–150).

## Writing rules

- **Concise.** Claude is smart: include only project-specific facts, decisions, templates, checklists, pitfalls. Cut generic explanations.
- **Degrees of freedom:** exact scripts/commands for fragile steps; heuristics for judgment calls.
- **Progressive disclosure:** bulky material in sibling files (`reference.md`, `templates/x.md`, `data.json`) linked **directly** from SKILL.md, one level deep. Files >100 lines start with a table of contents.
- **Consistent terms** across the team: ShoeProvider, RulesConfig, Card, Deploy Preview, persona names.
- **No time-sensitive statements**; put legacy info in an "Old patterns" section.
- Forward-slash paths. Say whether a script should be *run* or *read*.
- For multi-step work include a copyable checklist and a validate → fix → repeat loop.
- End with a **Handoff** line: which agent receives the output.

## Process (evaluations first)

```
- [ ] 1. Find the gap: what did an agent get wrong or keep asking without this skill?
- [ ] 2. Write 3 eval scenarios (see agent-evaluation for format)
- [ ] 3. Write the minimal skill that fixes the gap
- [ ] 4. Run the evals with a fresh agent; compare to baseline
- [ ] 5. Iterate; then add the skill to the owning agent's `skills:` list
- [ ] 6. python3 scripts/validate_team.py
- [ ] 7. Log in docs/agents/CHANGELOG.md
```

## Description examples

Good: `Builds basic-strategy charts as JSON for a given RulesConfig. Use when creating or checking hard/soft/pair strategy tables, H17 vs S17, DAS or surrender variants.`
Bad: `Helps with strategy.`
