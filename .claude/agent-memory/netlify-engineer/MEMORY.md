# Harbor memory

- Dr. Lee deploys MANUALLY: connects GitHub fenago/blackjack21 (branch main) in the Netlify UI. Agents have no Netlify access; runbook is written for Dr. Lee in plain English.
- netlify.toml (2026-12-01): Node 22, npm run build -> dist, SPA fallback last, /assets/* 404 rule before it (stale chunks), immutable cache on /assets/*, CSP direct-API mode (deckofcardsapi.com in img/connect, worker-src self blob:, font-src self data:).
- CSP pitfalls: inline <script> in index.html is blocked (tell Kai/Nova); Netlify preview Drawer may be blocked; avoid deprecated Permissions-Policy features (interest-cohort) — console noise.
- deck-proxy and Blobs: optional, not built for the draft.
- Validate TOML with python3 tomllib.
- Team Console (2026-12-01): ONE router function netlify/functions/team-api.ts (path /api/team, /api/team/*), shared code in _lib/ (no index.ts there). Agent defs bundled via scripts/build-team-agents.mjs -> _lib/agent-definitions.generated.ts (committed; regenerated in npm run build + typecheck). tsconfig.functions.json typechecks functions (bundler resolution, .ts imports).
- Managed Agents SDK 1.16 pitfalls: events.list has NO after-id param (opaque page cursor + created_at filters) -> scan + slice by TeamEvent id; skip processed_at=null events. Child-thread tool calls are NOT on the session stream (read threads.events.list). system.message must be last and right after user.message. SDK APIError.message is "400 {json}" -> read err.error.error.message. Roster pins specialist versions -> re-update Ace when any specialist changes.
- Parallel agents share tests/unit/team with Nova and may commit WIP mid-task; Vite build lock errors = another agent building, just retry.
