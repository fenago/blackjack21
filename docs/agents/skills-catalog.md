# Skills Catalog

All skills, grouped by the agent that owns them. This file is generated from the agent files; edit those, not this one.

**11 agents · 98 skill assignments · 97 unique skills**

## Shared skills (build once, give to several agents)

| Skill | Used by |
|---|---|
| `deck-of-cards-api` | Solution Architect, Game Engine Developer |

## [1. Orchestrator](01-orchestrator.md)

| Skill | What it covers |
|---|---|
| `task-decomposition` | Split a request into tasks with dependencies; decide what can run in parallel |
| `agent-routing` | Match each task to the agent that owns it, using the routing table |
| `status-reporting` | Short, plain-English updates: done / in progress / blocked / needs your decision |
| `decision-escalation` | Recognize decisions that are Dr. Lee's to make, and present them as clear options with a recommendation |
| `integration-check` | Confirm the outputs fit together (interfaces match, QA passed, preview deployed) |
| `handoff-briefing` | Give each agent a complete, self-contained brief: goal, inputs, definition of done |

## [2. Meta Agent](02-meta-agent.md)

| Skill | What it covers |
|---|---|
| `agent-authoring` | Write an agent's role, mission, limits, allowed tools and handoff rules |
| `skill-authoring` | Package repeatable know-how (checklists, reference tables, procedures) as reusable skills |
| `agent-evaluation` | Score agent outputs against their "done when" criteria; spot weak points |
| `prompt-refinement` | Tighten instructions based on observed failures; version the changes |
| `tool-permissioning` | Give each agent only the tools it needs |
| `team-topology` | Decide when to merge, split, add or retire roles |
| `knowledge-sync` | Feed project knowledge (API research, strategy specs) into the relevant skills |

## [3. Product Owner / Business Analyst](03-product-owner.md)

| Skill | What it covers |
|---|---|
| `scope-definition` | The one-page brief: in scope, out of scope, assumptions, risks |
| `user-stories` | Stories plus testable acceptance criteria, e.g. "I can compare Basic Strategy vs Hi-Lo over 100k hands and see EV ± 95% confidence interval" |
| `success-metrics` | What "working" means, e.g. basic-strategy house edge within tolerance, a full hand playable in under 3 taps, simulation of 100k hands in under 10 s |
| `prioritization` | Rank the backlog by value and effort (MoSCoW) |
| `persona-definition` | Who the product is for, built jointly with UX (e.g. "The Curious Strategist", "The Aspiring Counter") |
| `demo-planning` | The script and data for showing off the proof of concept |

## [4. Blackjack Strategist & Math Expert](04-blackjack-strategist.md)

| Skill | What it covers |
|---|---|
| `blackjack-rules` | H17/S17, DAS, surrender (late/early), 3:2 vs 6:5, re-splitting, split aces, insurance, peek rules, deck count, penetration |
| `basic-strategy-tables` | Hard/soft/pair charts for each rule set, in a format code can read (e.g. JSON) |
| `card-counting-systems` | Hi-Lo, KO, Omega II tag values; running count → true count; deck estimation |
| `bet-spread-design` | Betting ramps tied to the true count; bankroll sizing |
| `strategy-deviations` | Illustrious 18, Fab 4 surrenders, insurance at true count ≥ +3 |
| `betting-systems` | Martingale, Paroli, flat betting; showing that they don't change the house edge |
| `simulation-statistics` | EV per hand, standard deviation (~1.15 units), confidence intervals, hands needed, risk of ruin |
| `known-benchmarks` | Published house edges by rule set, for checking the simulator |

## [5. UX & Customer Experience Designer](05-ux-cx-designer.md)

| Skill | What it covers |
|---|---|
| `customer-journey-mapping` | Stages (discover → first hand → learn strategy → run Lab → compare → return), with goals, actions, emotions and pain points at each |
| `persona-and-jobs-to-be-done` | Personas and their "jobs" (e.g. "help me *know* whether counting is worth it"), built with the Product Owner |
| `information-architecture` | Navigation, screen list, what lives where, naming |
| `user-flow-design` | Step-by-step flows: play a hand, split/double, configure rules, run a simulation, compare results |
| `micro-interaction-design` | Specs using Saffer's model (trigger, rules, feedback, loops/modes) for dealing, hit/stand, chip bets, win/bust/blackjack moments, coach hints, simulation progress, result reveals |
| `motion-ux-principles` | Purposeful motion: timing (typically 150–400 ms), easing, ordering of staggered animations, continuity, never blocking input; reduced-motion alternatives |
| `feedback-and-state-design` | Loading, empty, error (API down, deck expired), success, and in-progress states |
| `onboarding-design` | First-run experience, "teach while playing" coach mode, tooltips |
| `data-storytelling-ux` | Making EV, confidence intervals and risk of ruin understandable: plain-language summaries first, detail on demand |
| `usability-heuristics` | Nielsen's 10 heuristics review; cognitive load; Fitts's law for tap targets |
| `accessibility-ux` | WCAG 2.2 AA flows, keyboard paths, screen-reader announcements for dealt cards and results |
| `component-sourcing-21st-reactbits` | Search 21st.dev and React Bits for interaction patterns that match the spec; give the UI Designer a short list |
| `ux-acceptance-criteria` | Turn the flows and micro-interactions into checks QA can test |

## [6. UI Designer (Apple-style glass)](06-ui-designer.md)

| Skill | What it covers |
|---|---|
| `glassmorphism-design` | Glass levels, blur and saturation recipes, edge highlights, layering, when *not* to use glass |
| `apple-hig-visual-language` | Apple-style hierarchy, materials, spacing, typography and depth, used as inspiration only |
| `design-tokens` | Tokens as Tailwind theme settings and CSS variables, light and dark |
| `tailwind-shadcn-theming` | Theming shadcn/ui and 21st.dev components to the glass system |
| `21st-dev-sourcing` | Search, compare and install 21st.dev components (and its theme tools); adapt them to our tokens |
| `reactbits-sourcing` | Pick React Bits backgrounds, text effects and animated components; tune their props to fit our style |
| `motion-visual-design` | Visual motion specs: spring and easing curves, durations, depth and parallax, flips for card reveals |
| `card-table-visual-design` | Table layout, card wells, chip design, dealer and player areas, phone vs desktop |
| `data-viz-styling` | Glass-friendly charts: bankroll curves, EV bars, confidence bands, legible in both themes |
| `iconography-and-typography` | Icon set, type scale, number formatting for totals and money |
| `visual-accessibility` | WCAG contrast on glass, focus rings, color-blind-safe suit colors and chart palettes, reduced-transparency fallback |
| `performance-aware-design` | Limits on stacked blur layers and heavy WebGL backgrounds; a lighter look for low-power devices |
| `third-party-license-check` | Check each 21st.dev and React Bits component's license; record where it came from |

## [7. Solution Architect](07-solution-architect.md)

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

## [8. Game Engine Developer](08-game-engine-developer.md)

| Skill | What it covers |
|---|---|
| `hand-evaluation` | Soft and hard totals, blackjack (natural) detection, busts, pairs |
| `game-state-machine` | Bet → deal → peek/insurance → player actions (hit/stand/double/split/surrender) → dealer play → settle |
| `rules-engine` | Apply `RulesConfig` options (H17/S17, DAS, 3:2 vs 6:5, splits, surrender) |
| `strategy-plugin-api` | A Strategy interface returning an action and a bet; loading tables from the Strategist's JSON |
| `seeded-rng-shoe` | Shuffle with a seeded random generator; cut card and penetration; reshuffle |
| `deck-of-cards-api` | Shared skill: endpoints, card codes, the multi-deck pile problem, errors returned as HTTP 200, deck expiry (from `/docs`) |
| `api-shoe-client` | Deck of Cards API client: check `success`, retry, detect expiry, fall back to LocalShoe |
| `card-counting-engine` | Running count, true count, deck estimation |
| `batch-simulation` | Run 100k+ hands in a Web Worker with progress events; collect statistics |
| `unit-testable-design` | Pure functions, dependency injection, deterministic tests |

## [9. Frontend Developer](09-frontend-developer.md)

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

## [10. Netlify Engineer](10-netlify-engineer.md)

| Skill | What it covers |
|---|---|
| `netlify-config` | `netlify.toml`: build command, publish directory, redirects, headers, Node version |
| `netlify-deploys` | Automatic deploys from git, Deploy Previews, branch deploys, rollbacks, deploy notifications |
| `netlify-functions` | Serverless functions (TypeScript), a caching proxy, timeouts and limits |
| `netlify-blobs` | Key-value storage for saved results |
| `netlify-env-and-cli` | Environment variables, `netlify dev` locally, linking the site, CLI deploys |
| `web-performance-hosting` | Caching static files, compression, Lighthouse checks on previews |
| `security-headers` | Content-Security-Policy (allowing deckofcardsapi.com images and API calls), HSTS, referrer policy |

## [11. QA & Verification Engineer](11-qa-verification.md)

| Skill | What it covers |
|---|---|
| `unit-testing` | Hand totals and payouts; edge cases (A+A+9, split aces, soft 17, dealer blackjack peek) |
| `strategy-validation` | Automatically compare the strategy charts in the code to the Strategist's JSON |
| `statistical-verification` | Basic-strategy EV within tolerance of the benchmark (≈ −0.5% for standard 6-deck S17 DAS); repeatable seeded runs |
| `e2e-testing` | Playwright scripts for both screens on the Deploy Preview, phone and desktop sizes |
| `api-failure-testing` | Expired deck (404), short draw, API down → LocalShoe fallback |
| `accessibility-testing` | axe scans, keyboard-only play, screen-reader announcements, contrast on glass |
| `motion-and-interaction-qa` | Micro-interactions match their timing specs, never block input, and respect reduced motion |
| `visual-regression` | Screenshot comparisons of the glass UI in both themes |
| `performance-testing` | 100k-hand simulation time; 60 fps during animations; Lighthouse scores |
