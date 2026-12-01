# Blackjack21: Team Handbook

An **educational blackjack strategy lab** for Dr. Lee: a glass-styled React web app, hosted **only on Netlify**, that plays blackjack with the [Deck of Cards API](docs/deck-of-cards-api.md) and simulates strategies to compare them. No real money.

This project is run by an 11-agent team. Opening Claude Code here starts **Ace**, the orchestrator (set in `.claude/settings.json`). Ace delegates to the specialists.

## Team

| Persona | Agent slug | Role | Role doc |
|---|---|---|---|
| Ace | `orchestrator` | Chief of staff; Dr. Lee's single point of contact | docs/agents/01-orchestrator.md |
| Quill | `meta-agent` | Builds and improves agents and skills | docs/agents/02-meta-agent.md |
| Morgan | `product-owner` | Scope, stories, metrics, demo | docs/agents/03-product-owner.md |
| Vance | `blackjack-strategist` | Rules, strategy, counting, statistics (final authority) | docs/agents/04-blackjack-strategist.md |
| Juni | `ux-cx-designer` | Journeys, flows, micro-interaction behavior | docs/agents/05-ux-cx-designer.md |
| Lumen | `ui-designer` | Apple-inspired glass visuals, 21st.dev / React Bits | docs/agents/06-ui-designer.md |
| Kai | `solution-architect` | Architecture, interfaces, ADRs | docs/agents/07-solution-architect.md |
| Dex | `game-engine-developer` | Engine, shoes, strategies, simulation | docs/agents/08-game-engine-developer.md |
| Nova | `frontend-developer` | React UI and animation | docs/agents/09-frontend-developer.md |
| Harbor | `netlify-engineer` | Netlify build, deploy, Functions, Blobs | docs/agents/10-netlify-engineer.md |
| Vera | `qa-verification` | Tests and verification | docs/agents/11-qa-verification.md |

All skills, grouped by owner: docs/agents/skills-catalog.md. Agent files: `.claude/agents/`. Skills: `.claude/skills/`.

## Where things live

| What | Path | Owner |
|---|---|---|
| Status board / open decisions | docs/status.md, docs/decisions-needed.md | Ace |
| Agent change log | docs/agents/CHANGELOG.md | Quill |
| Product brief, backlog, stories, personas | docs/product/ | Morgan |
| Rules spec, benchmarks | docs/strategy/ | Vance |
| Strategy charts (JSON) | data/strategy/ | Vance |
| Journeys, flows, micro-interactions, UX criteria | docs/ux/ | Juni |
| Tokens, screens, motion specs, component manifest | docs/ui/ | Lumen |
| Architecture, interfaces, ADRs | docs/architecture/ (adr/NNNN-title.md), src/types/ | Kai |
| Engine, shoes, strategies, simulation worker | src/engine/, src/shoe/, src/strategies/, src/sim/ | Dex |
| UI and components | src/ui/, src/components/ (ui/, 21st/, reactbits/) | Nova |
| Netlify config, functions, runbook | netlify.toml, netlify/functions/, docs/ops/ | Harbor |
| Tests and QA reports | tests/, docs/qa/ | Vera |
| Knowledge from Dr. Lee | knowledge/_shared/, knowledge/<slug>/ | Dr. Lee |

## Stack (default; changes need an ADR from Kai)
React + TypeScript + Vite · Tailwind CSS + shadcn/ui · 21st.dev + React Bits components (copied into `src/components/`) · Motion · Vitest + Playwright · Simulations in a Web Worker · Netlify only (static hosting, Deploy Previews, optional Functions and Blobs).

## Core contracts (canonical source: docs/architecture/interfaces.md, once Kai writes it)
- `Card` = the Deck of Cards API card shape `{code, value, suit, image, images}`. A ten is `0` in `code` and `"10"` in `value`.
- `ShoeProvider` = `newShoe(decks)`, `draw(n)`, `remaining()`, `needsReshuffle()`, `reshuffle()`. Implemented by `ApiShoe` (interactive play) and a seeded `LocalShoe` (simulation and tests).
- `RulesConfig` default: 6 decks, dealer stands on soft 17, double after split, double any two, no surrender, blackjack pays 3:2, dealer peeks, split to 4 hands, no resplitting aces, 75% penetration.
- `Strategy` = `{id, name, decide(ctx), bet(ctx)}`.

## Testability contracts (Vera relies on these; Kai, Dex and Nova must provide them)
- `?shoe=local&seed=<n>` URL parameter: the Play screen deals from a seeded `LocalShoe` so end-to-end tests are repeatable.
- The simulation worker's `done` message includes `elapsedMs`.
- Animated elements expose `data-motion-state` (e.g. `idle`, `running`, `done`) so motion QA can measure them.
- Shared QA report template: `.claude/skills/e2e-testing/qa-report-template.md`.

## Ground rules for every agent
1. Before a task, read `knowledge/_shared/` and your own `knowledge/<slug>/` folder, then your agent memory.
2. Vance's specs and charts are the source of truth for blackjack; Kai's interfaces are the contract for code.
3. Stay in your lane; name the right agent when work belongs elsewhere.
4. Netlify only. Production deploys need Dr. Lee's explicit approval.
5. Accessibility (WCAG 2.2 AA), reduced motion and reduced transparency are required.
6. Check the license of every third-party component before using it.
7. Educational use only; no real-money gambling advice.
8. After changing agents or skills, run `python3 scripts/validate_team.py`.
