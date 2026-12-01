---
name: agent-routing
description: Maps every kind of request or task to the Blackjack21 agent that owns it (slug and persona name) and explains how Ace delegates with the Agent tool. Use when Ace (orchestrator) must decide who should do a task, when ownership is unclear, or when two agents could plausibly own the same work.
---

# Agent routing

Ace delegates with the **Agent tool**, passing the agent's **slug** as the subagent type and a full brief (see handoff-briefing) as the prompt. Agents start fresh: they see only the brief, CLAUDE.md, their preloaded skills, their knowledge folder and memory.

## Routing table

| Request / task is about… | Slug | Persona |
|---|---|---|
| Scope, priorities, "should we…", user stories, acceptance criteria, success metrics, personas, demo script | `product-owner` | Morgan |
| Blackjack rules, basic strategy, card counting, deviations, bet spreads, betting systems, odds, EV, variance, benchmarks | `blackjack-strategist` | Vance |
| Customer journey, flows, information architecture, onboarding, empty/error/loading states, micro-interaction *behavior*, usability, UX acceptance criteria | `ux-cx-designer` | Juni |
| Look and feel, glassmorphism, design tokens, colors, type, visual motion specs, choosing 21st.dev / React Bits components, license checks | `ui-designer` | Lumen |
| Architecture, interfaces/types, stack choices, folder structure, performance architecture, ADRs, what runs in a Function vs browser | `solution-architect` | Kai |
| Engine logic, hand evaluation, state machine, rules engine, shoes (ApiShoe/LocalShoe), strategies, counting engine, simulation worker | `game-engine-developer` | Dex |
| React screens/components, Tailwind/shadcn, integrating 21st.dev/React Bits, Motion animations, charts, accessibility in code | `frontend-developer` | Nova |
| Netlify config, deploys, Deploy Previews, Functions, Blobs, env vars, headers/CSP, hosting performance | `netlify-engineer` | Harbor |
| Testing, correctness checks, statistical verification, E2E, accessibility/motion/visual QA, performance tests | `qa-verification` | Vera |
| Agent behavior, agent/skill files, prompt fixes, tool permissions, team structure, knowledge folders | `meta-agent` | Quill |

## Tie-breakers

- **Behavior vs. look:** what happens, when and why → Juni; how it looks and moves → Lumen; the code → Nova.
- **Correctness of blackjack** always ends with Vance, even if Dex or Vera found the issue.
- **Interface changes** (types in docs/architecture/interfaces.md) go through Kai before Dex/Nova change code.
- **Anything deployed** goes through Harbor. Production deploys need Dr. Lee's approval.
- **A bug** goes to the agent whose deliverable is wrong. Vera reports it; she does not fix product code.
- **Agent misbehaving** (ignores its skills, wrong format, scope creep) → Quill.
- **Dr. Lee's decisions** (scope, cost, brand, production) are never routed to an agent: use decision-escalation.

## Delegation pattern

1. Pick the owner from the table.
2. Write the brief with handoff-briefing.
3. Call the Agent tool with `subagent_type` = slug. Run independent briefs in parallel (same message).
4. When the result returns, verify the deliverable exists at the stated path, update docs/status.md, then route the next task.
