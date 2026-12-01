---
name: netlify-config
description: Writes and maintains the Blackjack21 netlify.toml (build command, publish directory, functions directory, SPA fallback redirect, cache and security headers, deploy contexts) and validates it on a Deploy Preview. Use when creating or changing netlify.toml, build settings, redirects, headers, Node version, deploy-context settings, or when a Netlify build or route behaves unexpectedly.
---

# Netlify configuration (netlify.toml)

Owner: Harbor (netlify-engineer). `netlify.toml` at the repo root is the single source of truth for build config. Do not change build settings in the Netlify UI without mirroring them here.

## Starter netlify.toml

```toml
# Blackjack21 — Vite + React + TypeScript SPA on Netlify

[build]
  command = "npm run build"
  publish = "dist"

[build.environment]
  # Keep in sync with .nvmrc / package.json "engines". Use the current Node LTS.
  NODE_VERSION = "22"

[functions]
  # Default location; listed explicitly so nobody moves it by accident.
  directory = "netlify/functions"

# Vite emits content-hashed files to dist/assets/: safe to cache forever.
[[headers]]
  for = "/assets/*"
  [headers.values]
    Cache-Control = "public, max-age=31536000, immutable"

# Security headers for every route. Full rationale: see the security-headers skill.
[[headers]]
  for = "/*"
  [headers.values]
    Content-Security-Policy = "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: https://deckofcardsapi.com; connect-src 'self' https://deckofcardsapi.com; worker-src 'self' blob:; font-src 'self'; frame-ancestors 'none'; base-uri 'self'; form-action 'self'; object-src 'none'"
    X-Content-Type-Options = "nosniff"
    Referrer-Policy = "strict-origin-when-cross-origin"
    Permissions-Policy = "camera=(), microphone=(), geolocation=(), payment=()"
    Strict-Transport-Security = "max-age=31536000"

# SPA fallback: any path with no matching file serves index.html (200, not a redirect).
# force defaults to false, so real files in dist/ (and /assets/*) still win.
[[redirects]]
  from = "/*"
  to = "/index.html"
  status = 200
```

## Rules that bite

- **Redirects and headers are global.** They are NOT scoped by `[context.*]` blocks, wherever you write them. For per-deploy rules use `_redirects` / `_headers` files in `public/` (copied to `dist/`).
- **Functions with a `path` win over static files and the SPA redirect.** The `deck-proxy` function (see netlify-functions) is safe alongside `/*` → `/index.html`.
- **Keep the SPA rule last** in the file. Rules are evaluated top to bottom, first match wins.
- **No secrets in this file.** It is committed. Use the env CLI or UI (see netlify-env-and-cli). This project needs no secrets: the Deck of Cards API has no key.
- **Context blocks** (`[context.production]`, `[context.deploy-preview]`, `[context.branch-deploy]`) override `[build]` for that context only. Use them only when a context truly differs. Example: `[context.deploy-preview.environment]` with `VITE_SHOW_DEBUG = "true"`.
- If the CSP changes, change it here and in the security-headers skill together.

## Validate → fix → repeat

```
Config Progress:
- [ ] npm run build succeeds locally and dist/index.html exists
- [ ] TOML parses (netlify build --dry, or netlify dev starts without config errors)
- [ ] Push branch → Deploy Preview builds green
- [ ] curl -sI <preview>/                → 200, CSP header present
- [ ] curl -sI <preview>/lab            → 200 text/html (SPA fallback works)
- [ ] curl -sI <preview>/assets/<file>.js → Cache-Control immutable
- [ ] curl -s  <preview>/api/deck/new/shuffle/?deck_count=6 → JSON, not index.html (only if deck-proxy is enabled)
- [ ] Browser console on preview: zero CSP violations while playing a hand and loading card images
```

Any failure: fix netlify.toml, push, re-check the whole list.

## Handoff
Record config changes in `docs/ops/netlify-runbook.md` (what changed, why, preview URL). Tell Kai (solution-architect) if a header or route change affects the app architecture, and Vera (qa-verification) so she re-runs the E2E and accessibility suites on the new preview.
