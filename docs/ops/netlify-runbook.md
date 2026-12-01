# Blackjack21 on Netlify: runbook

Owner: Harbor (netlify-engineer). For Dr. Lee, who deploys by hand from the Netlify UI.

Netlify renames buttons from time to time ("site" is now often "project"). If a label differs, look for the nearest match; the steps are the same.

## What Netlify will do

- Repo: `fenago/blackjack21`, branch `main`.
- Build settings come from `netlify.toml` at the repo root, so you don't type them:
  - Build command: `npm run build`
  - Publish directory: `dist`
  - Node version: 22
- The game needs no environment variables or secrets (the Deck of Cards API has no key).
- The optional Team Console (`/team`) needs three secret environment variables. Setup steps: `docs/ops/team-console-setup.md`.

## 1. Connect the repo (once)

1. Log in at https://app.netlify.com.
2. **Add new project** (or **Add new site**) → **Import an existing project**.
3. Choose **GitHub**. Approve the Netlify app for the `fenago` account if asked; you can limit it to the `blackjack21` repo.
4. Pick **fenago/blackjack21**.
5. **Branch to deploy:** `main`.
6. Check the build settings show `npm run build` and `dist`. They are read from `netlify.toml`; leave the fields as they are.
7. Optional: set a project name (it becomes `<name>.netlify.app`).
8. Click **Deploy**.

## 2. First deploy

- The build takes about 1 to 3 minutes. Watch it under **Deploys** → the top entry → **Deploy log**.
- Green "Published" means it is live at `https://<name>.netlify.app`.
- Red "Failed": open the deploy log, copy the last 30 lines, and send them to Ace. Nothing live changes when a build fails.

## 3. Check it (5 minutes)

1. Open the site. The table loads with no blank screen.
2. Deal a hand. Cards appear (images come from deckofcardsapi.com).
3. Open the Strategy Lab and run a short simulation. Progress moves and results appear.
4. Reload the page while on the Lab URL. It still loads (not "Page not found").
5. Optional, for the curious: open the browser console (F12). There should be no red messages mentioning "Content Security Policy".

If any step fails, tell Ace what you saw and on which URL.

Optional header check from a terminal:

```bash
curl -sI https://<name>.netlify.app/ | grep -i -E "content-security|strict-transport|nosniff|referrer|permissions"
```

## 4. Roll back (one click, no rebuild)

Use this if a new deploy breaks the live site.

1. **Deploys** → click an earlier deploy marked as working (a production deploy from `main`).
2. Click **Publish deploy**. The old version is live within seconds.
3. Then click **Lock to stop auto publishing** (top of the Deploys page), so the next push to `main` doesn't put the broken version back.
4. Tell Ace. The team fixes the bug on a branch; when you approve the fix, publish it and click **Unlock** to resume automatic publishing.

Rollback does not undo environment variable changes (only the Team Console uses any) and does not undo Team Console data: the agent IDs live in the site-wide Blobs store `team`, which is kept across deploys and rollbacks.

## 5. Turn on Deploy Previews

A Deploy Preview is a private test copy of the site built from a pull request, at its own URL. It never touches the live site. This is how you review changes before they go live.

1. **Project configuration** (or **Site configuration**) → **Build & deploy** → **Continuous deployment** → **Branches and deploy contexts** → **Configure**.
2. **Deploy Previews:** "Any pull request against your production branch".
3. Optional: **Branch deploys:** "All" (or list specific branches) if you want a URL for every branch too.
4. **Save**.

New projects usually have Deploy Previews on already; this confirms it. After that, every pull request on GitHub gets a comment with its preview link.

## 6. Recommended: approve before going live

To make "nothing goes live without my approval" automatic:

- **Deploys** → **Lock to stop auto publishing**. Merges to `main` still build, but stay unpublished until you open that deploy and click **Publish deploy**.
- To go back to automatic publishing: **Unlock**.

## Reference: what netlify.toml sets

| Setting | Value | Why |
|---|---|---|
| SPA fallback | `/*` → `/index.html` (200) | Reloading `/lab` etc. works |
| Missing `/assets/*` | 404 | An old cached chunk name gets a clean error, not HTML |
| `/assets/*` cache | 1 year, immutable | Vite file names change when content changes |
| CSP | self only, plus `deckofcardsapi.com` for API calls and card images; workers from self and `blob:`; inline styles allowed | Blocks injected scripts without breaking the app |
| Other headers | HSTS, nosniff, strict-origin-when-cross-origin referrer, Permissions-Policy (camera, mic, location, payment, USB off) | Standard hardening |

Known effects of the CSP:
- An inline `<script>` added to `index.html` will be blocked. Use a file in `src/` instead.
- The Netlify Deploy Preview toolbar (the "Drawer") may not load on previews because of the CSP. The app is unaffected; you can turn the toolbar off under project settings if it shows errors.
- New outside origins (fonts, analytics, CDNs) must be added to the CSP by Harbor first.

## Optional later: deck-proxy function

Not built for the draft. A small Netlify Function could route Deck of Cards API calls and card images through our own domain (`/api/deck/*`, `/api/card-img/*`) for timeouts, consistent errors and image caching. If enabled, the CSP tightens to same-origin only. Needs Kai's sign-off.

## Team Console (Functions + Blobs)

Details and Dr. Lee's setup: `docs/ops/team-console-setup.md`. Contract: `docs/architecture/team-console.md`.

| Piece | Where | Notes |
|---|---|---|
| Function | `netlify/functions/team-api.ts`, path `/api/team` and `/api/team/*` | One router for all endpoints; wins over the SPA fallback because it declares a `path` |
| Shared code | `netlify/functions/_lib/` | passcode check, Anthropic client, GitHub REST, Blobs, event normalizer, setup |
| Agent definitions | `_lib/agent-definitions.generated.ts` | Generated from `.claude/agents/*.md` by `scripts/build-team-agents.mjs`, first step of `npm run build` and `npm run typecheck`; bundled by esbuild (no runtime file reads, no `included_files`) |
| Blobs | site-wide store `team`, key `ids.json` | Environment ID, 11 agent IDs, versions and definition hashes. Survives redeploys and rollbacks |
| Env vars | `ANTHROPIC_API_KEY`, `GITHUB_TOKEN`, `TEAM_PASSCODE` (+ optional `TEAM_SESSION_BUDGET_USD`, `GITHUB_REPO`, `ANTHROPIC_WORKSPACE_ID`, `SITE_NAME`) | Functions scope only; never `VITE_` |
| Responses | `Cache-Control: no-store` | Never cached at the CDN |

Publishing from `/team` merges an `agent/*` branch into `main`: that is a production deploy, made by Dr. Lee's own click (with a confirmation step). With production locked (section 6) it still waits for **Publish deploy** in Netlify.

Smoke checks on a deploy with the variables set:

```bash
curl -s https://<site>/api/team/status -H "x-team-passcode: <passcode>"   # JSON, configured: true
curl -s -o /dev/null -w "%{http_code}\n" https://<site>/api/team/status    # 401 (no passcode)
curl -s -o /dev/null -w "%{http_code}\n" https://<site>/api/team/nope -H "x-team-passcode: <passcode>"  # 404 JSON, not index.html
netlify logs --source functions --function team-api --since 1h            # no secrets, no unexpected errors
```

Rollback: delete `TEAM_PASSCODE` and redeploy (every Team Console request is refused; the game is unaffected), or roll back to a deploy from before the function existed (section 4). Revoke the GitHub token and the Anthropic key if access must end immediately.

## Change log

### 2026-12-01 — config — initial netlify.toml and runbook (draft)
- Deploy ID / URL: none yet (Dr. Lee deploys manually from `main`)
- What: build settings, Node 22, SPA fallback, asset caching, security headers
- Rollback: Publish the previous deploy in the UI; revert the commit on `main`
- Smoke checks: pending first deploy (section 3)

### 2026-12-01 — config — Team Console server side (Functions + Blobs)
- Deploy ID / URL: none yet (needs Dr. Lee's env vars, then a deploy)
- What: `netlify/functions/team-api.ts` (+ `_lib/`), Blobs store `team`, `[functions] node_bundler = "esbuild"`, build step that bundles agent definitions; CSP unchanged (`connect-src 'self'` already covers `/api/team/*`)
- Rollback: delete `TEAM_PASSCODE` and redeploy, or Publish the previous deploy; revert the commit on `main`
- Smoke checks: pending (see "Team Console" section)
