# Blackjack21 Agent Team

The roles, responsibilities and skills for the agents that will build the Blackjack21 proof of concept.
**Status: documentation only. No agents or skills have been built yet.**

## Proof-of-concept goal

A web app, hosted only on **Netlify**, with two screens:

1. **Play:** a glass-style blackjack table that deals from the [Deck of Cards API](../deck-of-cards-api.md), with an optional strategy coach.
2. **Strategy Lab:** run thousands of simulated hands with a local shoe that can repeat the same shuffle, and compare techniques (basic strategy, Hi-Lo counting, betting systems) by expected value and bankroll.

See [../blackjack-integration-notes.md](../blackjack-integration-notes.md) for the architecture these roles build toward.

## Team (11 agents)

| # | Agent | Layer | One-line mission |
|---|---|---|---|
| 1 | [Orchestrator](01-orchestrator.md) | Control | Dr. Lee's single point of contact; plans, assigns work and combines the results |
| 2 | [Meta Agent](02-meta-agent.md) | Control | Writes, evaluates and improves the other agents and skills |
| 3 | [Product Owner / Business Analyst](03-product-owner.md) | Business | Keeps the proof of concept small; defines scope, user stories and success measures |
| 4 | [Blackjack Strategist & Math Expert](04-blackjack-strategist.md) | Domain | Final authority on rules, strategy charts, counting and statistics |
| 5 | [UX & Customer Experience Designer](05-ux-cx-designer.md) | Experience | Customer journeys, flows, usability and micro-interaction specs |
| 6 | [UI Designer (Apple-style glass)](06-ui-designer.md) | Experience | Visual system, glass design tokens, and picking components from 21st.dev and React Bits |
| 7 | [Solution Architect](07-solution-architect.md) | Technical | System design, interfaces, tech stack, decision records |
| 8 | [Game Engine Developer](08-game-engine-developer.md) | Technical | Game logic with no UI; the shoes; the simulation runner |
| 9 | [Frontend Developer](09-frontend-developer.md) | Technical | Builds the UI and micro-interactions in React from the UX and UI specs |
| 10 | [Netlify Engineer](10-netlify-engineer.md) | Technical | Build, deploy, preview, Functions and Blobs, all on Netlify |
| 11 | [QA & Verification Engineer](11-qa-verification.md) | Quality | Proves the game is *correct*, usable and accessible, not just that it runs |

Every skill, grouped by owner: **[skills-catalog.md](skills-catalog.md)**

## Org chart

```
                              Dr. Lee
                                 │
                       ┌─────────▼─────────┐
                       │ 1. Orchestrator   │◄──────── 2. Meta Agent
                       └─────────┬─────────┘          (builds/tunes all agents)
   ┌──────────────┬──────────────┼───────────────┬──────────────┬─────────────┐
   ▼              ▼              ▼               ▼              ▼             ▼
3. Product    4. Blackjack   Experience      7. Solution   10. Netlify   11. QA &
   Owner         Strategist   ┌───────┐         Architect      Engineer      Verification
                              ▼       ▼          │
                          5. UX/CX  6. UI     ┌──┴──────────┐
                          Designer  Designer  ▼             ▼
                              └──┬───┘     8. Game       9. Frontend
                                 └────────► Engine Dev    Developer ◄── UX + UI specs
```

## Default stack (decided by the Architect, confirmed by Dr. Lee)

The UI and UX tooling drives these choices: 21st.dev and React Bits are both **React** component sources (21st.dev is React, Tailwind CSS and shadcn/ui; React Bits offers JS or TS with CSS or Tailwind).

- **React + TypeScript + Vite** (static build)
- **Tailwind CSS + shadcn/ui** (base components), plus **21st.dev** and **React Bits** components, copied into our code
- **Motion** (formerly Framer Motion) for micro-interactions; other animation libraries only when a chosen React Bits component needs one
- **Web Worker** for simulations, so the UI never freezes
- **Netlify only:** static hosting, Deploy Previews, optional Netlify Functions (API proxy) and Netlify Blobs (saved results)

## How work flows

1. Dr. Lee → **Orchestrator** (request in plain English)
2. Orchestrator → **Product Owner** (scope, acceptance criteria)
3. In parallel: **Strategist** (rules and math spec) · **UX/CX** (journeys, flows, interaction specs) · **Architect** (interfaces, stack)
4. **UI Designer** turns the UX flows into the visual system and component picks
5. **Game Engine Dev** and **Frontend Dev** build against the Architect's interfaces
6. **QA** checks against the Strategist's numbers and the UX acceptance criteria
7. **Netlify Engineer** ships a Deploy Preview → Orchestrator → Dr. Lee approves → production
8. **Meta Agent** reviews how each agent performed and refines the agents and skills

## Ground rules for every agent

- The Strategist's specification is the source of truth for anything about blackjack.
- The Architect's interfaces are the contract. Changing one goes through the Architect.
- Nothing gets deployed except through the Netlify Engineer. No other hosting.
- Educational use only, no real money. Show an "educational simulator" disclaimer in the app.
- Accessibility and `prefers-reduced-motion` are required, not optional.
- Anything third-party (21st.dev and React Bits components) gets a license check before use.
