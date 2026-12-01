# Harbor memory

- Dr. Lee deploys MANUALLY: connects GitHub fenago/blackjack21 (branch main) in the Netlify UI. Agents have no Netlify access; runbook is written for Dr. Lee in plain English.
- netlify.toml (2026-12-01): Node 22, npm run build -> dist, SPA fallback last, /assets/* 404 rule before it (stale chunks), immutable cache on /assets/*, CSP direct-API mode (deckofcardsapi.com in img/connect, worker-src self blob:, font-src self data:).
- CSP pitfalls: inline <script> in index.html is blocked (tell Kai/Nova); Netlify preview Drawer may be blocked; avoid deprecated Permissions-Policy features (interest-cohort) — console noise.
- deck-proxy and Blobs: optional, not built for the draft.
- Validate TOML with python3 tomllib.
