# Agent Team Changelog

Maintained by Quill (meta-agent). Record every change to agents or skills: what changed, why, and which observed failure it fixes.

## 2026-12-01: Team built
- Created 11 subagents in `.claude/agents/` with personas, personalities, tool allowlists, preloaded skills and project memory.
- Created 97 skills in `.claude/skills/`, one per skill in the role docs (`deck-of-cards-api` shared by Kai and Dex).
- Orchestrator (Ace) set as the main session agent in `.claude/settings.json`, allowed to delegate to all 10 specialists.
- Per-agent knowledge folders in `knowledge/`, plus `knowledge/_shared/`.
- Added `scripts/validate_team.py` to check the wiring.
- Verified: `scripts/validate_team.py` passes (11 agents, 97 skills), `claude plugin validate .claude/agents` passes, and a live run of Ace delegating to Vance answered correctly from the preloaded skills.
- Strategy charts (4–8 decks, S17 DAS and H17 DAS) checked against Wizard of Odds and validated with `.claude/skills/basic-strategy-tables/validate_chart.py`.
