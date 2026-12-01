# 0001. Frontend stack

- Status: accepted
- Date: 2026-12-01
- Deciders: Kai; stack given by CLAUDE.md and approved by Dr. Lee via Ace

## Context
The first draft needs a fast static single-page app with a pure TypeScript engine that also runs in a Web Worker and in unit tests, a glass UI in dark and light themes, charts, and end-to-end tests. Two developers (Dex, Nova) must work in parallel from day one without installing packages at the same time.

## Decision
We use Vite 8 + React 19 + TypeScript 7, Tailwind CSS 4 (CSS-first config through `@tailwindcss/vite`) with shadcn-style components, Motion for animation, Recharts for charts, React Router 7, Vitest 5 + Testing Library + jsdom for unit tests and Playwright 1.63.0 for e2e tests. Every dependency is installed up front by Kai. Path aliases: `@/` -> `src/`, `@data/` -> `data/`.

## Consequences
- Good: boring, widely documented tools; one build produces the static `dist/` that Netlify serves; Vite bundles module workers and JSON imports with no extra plugins.
- Good: TypeScript project references check the pure modules twice, once against the DOM lib (app) and once against the WebWorker lib (worker), which catches DOM leaks into the engine.
- Bad / trade-offs: TypeScript 7 (native compiler) and Vite 8 are recent majors, so some community snippets target older APIs (`baseUrl` is gone in TS 7; use `paths` relative to the tsconfig). Recharts adds about 100 KB gzip, so it only loads on the lazy `/lab` route.
- Follow-ups: `@playwright/test` is pinned to exactly 1.63.0 to match the browsers pre-installed in the agent environment; upgrade both together. New dependencies go through Kai (performance-architecture checklist).
