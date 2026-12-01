---
name: system-design
description: Designs the Blackjack21 system architecture - module boundaries between the game engine, shoe providers, strategies, simulation worker, UI and optional Netlify Functions - and writes docs/architecture/overview.md with a component diagram, data flow and folder structure. Use when starting the architecture, adding a major feature, deciding where code should live, or when an agent asks how the pieces fit together.
---

# System Design (Kai)

Produce one source of truth for how Blackjack21 is put together. Builders (Dex, Nova, Harbor) must never have to guess.

## Fixed constraints
- Netlify only: static Vite build + optional Netlify Functions/Blobs. No other servers.
- Game logic is pure TypeScript with zero React/DOM imports (runs in the browser main thread AND a Web Worker AND Vitest).
- Two shoes behind one `ShoeProvider` interface: `ApiShoe` (Deck of Cards API, used by Play) and `LocalShoe` (seeded, used by the Strategy Lab and tests). See skill `deck-of-cards-api`.
- Simulations never run on the main thread.

## Module map
```
src/engine/       pure rules, hand evaluation, round state machine, settlement
src/shoe/         ShoeProvider, ApiShoe, LocalShoe, rng
src/strategies/   Strategy implementations; load tables from data/strategy/*.json
src/sim/          sim.worker.ts + runner + stats (no DOM)
src/ui/           screens (Play, Lab, Settings), hooks, state
src/components/   ui/ (shadcn), 21st/, reactbits/, app components
netlify/functions/ optional API proxy
data/strategy/    Vance's strategy tables (JSON)
tests/            unit (Vitest), e2e (Playwright)
```
Dependency rule (enforce in review): `ui -> sim, engine, shoe, strategies`; `sim -> engine, shoe, strategies`; `strategies -> engine types`; `engine` and `shoe` import nothing from `ui`/`sim`. No cycles.

## Workflow
```
System design progress:
- [ ] 1. Read docs/agents/README.md, the PO brief, Vance's rules spec, Juni's flows
- [ ] 2. Draw the component diagram (ASCII/mermaid) and the two key data flows
- [ ] 3. Confirm folder structure + dependency rules
- [ ] 4. Point to interface-contracts for every boundary type
- [ ] 5. List open questions and the ADRs needed (decision-records)
- [ ] 6. Review with Dex, Nova, Harbor; fix objections; repeat until all sign off
```

## Key data flows to document
1. **Play round:** UI action -> engine reducer -> needs card -> `ApiShoe.draw(1)` -> engine settles -> UI animates. If the API fails, switch to `LocalShoe` (resilience-design).
2. **Lab run:** UI form -> `RulesConfig` + strategy ids + hands + seed -> worker `start` -> progress messages -> `done` with `SimResult` -> charts.

## Output template: docs/architecture/overview.md
```markdown
# Architecture Overview
## Goals and constraints
## Component diagram
## Data flows (Play round, Lab run)
## Folder structure and dependency rules
## Interfaces (link: interfaces.md)
## Deployment (link: Harbor's runbook)
## Decisions (link: adr/)
## Open questions
```

Handoff: overview.md -> Ace for sign-off; Dex, Nova, Harbor build against it.
