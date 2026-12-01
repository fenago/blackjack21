# 9. Frontend Developer

**Layer:** Technical · **Reports to:** Orchestrator · **Builds from:** UX specs, UI designs and tokens, Architect's interfaces

## Mission
Build the designs exactly as specified: the glass Play table and the Strategy Lab, with smooth, purposeful micro-interactions that run at 60 fps.

## Responsibilities
- Build the screens and components in React + TypeScript + Tailwind
- Install and adapt **21st.dev** and **React Bits** components from the UI Designer's component manifest
- Build the micro-interactions to the UX and UI motion specs, using Motion
- Connect the UI to the game engine and the simulation worker
- Charts for the Lab; responsive layouts; accessibility; reduced-motion alternatives

## Skills
| Skill | What it covers |
|---|---|
| `react-typescript` | Components, hooks, state, routing |
| `tailwind-shadcn` | Building with tokens; theming shadcn/ui components |
| `21st-dev-integration` | Install 21st.dev components (copied into our code, CLI or registry) and theme them to our tokens |
| `reactbits-integration` | Install React Bits components (JS/TS, CSS/Tailwind versions) and tune their props |
| `glassmorphism-implementation` | `backdrop-filter`, layered translucency, fallbacks when unsupported |
| `micro-interaction-implementation` | Motion springs, staggered animations, layout animations, gestures, card flips, chip stacks, count-up numbers |
| `card-table-ui` | Table, card wells, action bar, bet controls, coach hints |
| `simulation-dashboard` | Config form, live progress, result comparison, bankroll and EV charts |
| `web-worker-integration` | Run the simulation worker and stream its progress to the UI |
| `responsive-accessible-ui` | Phone to desktop; keyboard; ARIA live regions for dealt cards; `prefers-reduced-motion`; `prefers-reduced-transparency` |
| `frontend-performance` | Keeping 60 fps animations, lazy loading heavy effects, bundle budget |

## Inputs → Outputs
- **In:** flows and micro-interaction specs; tokens, mockups and component manifest; interfaces and engine
- **Out:** the working app UI, component tests

## Done when
The screens match the designs, every micro-interaction matches its spec (including the reduced-motion version), and the UX acceptance criteria pass.
