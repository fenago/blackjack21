# blackjack21

An educational blackjack strategy lab: play hands on a glass-styled table and simulate strategies (basic strategy, card counting, betting systems) to compare them. Built by an 11-agent Claude Code team and deployed on Netlify.

## Talk to the team from the web app

The app's **Team** tab (`/team`) lets you chat with Ace or any specialist, and have them change the app. Changes land on `agent/*` branches with Netlify previews, and the **Publish** button puts them live. One-time setup: [docs/ops/team-console-setup.md](docs/ops/team-console-setup.md).

## Talk to the team in Claude Code

Open this repository in Claude Code. You'll be talking to **Ace**, the orchestrator, who delegates to the specialists:

Quill (meta) · Morgan (product) · Vance (blackjack math) · Juni (UX) · Lumen (UI) · Kai (architecture) · Dex (engine) · Nova (frontend) · Harbor (Netlify) · Vera (QA)

- Team guide: [docs/agents/README.md](docs/agents/README.md)
- Skills catalog: [docs/agents/skills-catalog.md](docs/agents/skills-catalog.md)
- Give agents knowledge: [knowledge/](knowledge/README.md)
- Team handbook (loaded by every agent): [CLAUDE.md](CLAUDE.md)
- API research: [docs/](docs/README.md)
- Check the wiring: `python3 scripts/validate_team.py`
