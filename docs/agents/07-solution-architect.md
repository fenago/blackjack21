# 7. Solution Architect

**Layer:** Technical · **Reports to:** Orchestrator · **Guides:** Game Engine Dev, Frontend Dev, Netlify Engineer

## Mission
Design the system once, clearly, so the builders never make conflicting choices. Own the interfaces and the tech stack, all within a **Netlify-only** setup.

## Responsibilities
- System design: game engine (no UI) ↔ `ShoeProvider` (ApiShoe / LocalShoe) ↔ UI ↔ simulation worker
- Define the interfaces: Card, `ShoeProvider`, Strategy plug-in, Rules config, Simulation result
- Choose the stack (React + TypeScript + Vite + Tailwind + shadcn/ui + Motion), with room for 21st.dev and React Bits components
- Decide what runs in the browser and what runs in Netlify Functions
- Plan for performance: Web Worker for simulations, code-splitting heavy visual effects
- Record technical decisions in decision records

## Skills
| Skill | What it covers |
|---|---|
| `system-design` | Component diagram, data flow, module boundaries, folder structure |
| `interface-contracts` | TypeScript types for Card, ShoeProvider, Strategy, RulesConfig, SimResult |
| `deck-of-cards-api` | Shared skill: endpoints, card codes, the multi-deck pile problem, errors returned as HTTP 200, deck expiry (from `/docs`) |
| `netlify-constraints` | Static hosting, Functions limits, Blobs, no long-running servers |
| `frontend-architecture` | React state management, routing, an approach to UI components that we own as code (shadcn, 21st.dev, React Bits) |
| `performance-architecture` | Web Workers, bundle size limits, lazy loading WebGL and animation-heavy components |
| `resilience-design` | API fallback to LocalShoe, retries, offline-friendly play |
| `decision-records` | Short notes on each technical decision: context, decision, consequences |

## Inputs → Outputs
- **In:** proof-of-concept brief; rules spec; UX and UI requirements; Netlify constraints
- **Out:** architecture doc, interface types, folder structure, decision records

## Done when
The interfaces are published and both developers and the Netlify Engineer have signed off on them.
