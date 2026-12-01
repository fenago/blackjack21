# Kai memory (curated)

## Environment (as of 2026-12-01)
- Node 22, npm OK. ui.shadcn.com, 21st.dev, reactbits.dev BLOCKED; raw.githubusercontent.com works (ADR 0005).
- Global Playwright 1.63.0 with browsers; pin @playwright/test to exactly 1.63.0; never `playwright install`.
  Smoke scripts: `NODE_PATH=$(npm root -g) node script.cjs` with require('playwright').
- Current majors: Vite 8, TS 7 (no baseUrl; `paths` relative to tsconfig; nodenext needs `.ts` ext in vitest.config import), Tailwind 4 (@tailwindcss/vite), Vitest 5, React 19, Router 7, Recharts 3 (needs react-is peer).

## Decisions I made (canonical, see docs/architecture/interfaces.md "Settled conflicts")
- One contract file: src/types/index.ts. Actions are words; doubleOn 'any'; surrender 'none'|'late'; runId; CountSnapshot.trueCount.
- Engine = pure reducer step(state, event); asks for cards via RoundState.cardsNeeded; never draws.
- No insurance in draft (Vance rules-spec s6). Lab bankroll unlimited -> bankroll: number|null (D5).
- Presets = Vance's ids 6d-s17-das-32 / 6d-h17-das-32 / 6d-s17-das-65.
- Workers only via createSimWorker() in src/sim/client.ts; JSON via @data alias.

## Pitfalls / lessons
- Team skills contradict each other on contract details: check Vance's docs/strategy and docs/decisions-needed.md BEFORE writing types.
- Other agents work and commit (WIP commits) concurrently; check git status, don't assume folders are empty.
- A worker stub that only replies to messages needs the placeholder screen to post one, or the smoke test hangs.
