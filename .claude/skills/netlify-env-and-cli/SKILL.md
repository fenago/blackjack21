---
name: netlify-env-and-cli
description: Manages Blackjack21's Netlify environment variables per deploy context and uses the Netlify CLI for linking, local emulation (netlify dev or the Vite plugin), draft deploys and logs. Use when setting or auditing environment variables, deciding what is safe to expose to the browser, running the site locally with Functions or Blobs, linking the repo to a Netlify site, or reading function or deploy logs.
---

# Environment variables and the Netlify CLI

Owner: Harbor (netlify-engineer).

## Environment variables

- **Browser exposure:** Vite inlines only `VITE_`-prefixed variables into the client bundle at build time. Anything `VITE_*` is public. Never put a secret in a `VITE_` variable.
- **This project needs no secrets.** The Deck of Cards API is keyless. If a secret ever appears, it is used only inside a Function (read `process.env.NAME` or `Netlify.env.get("NAME")` there) and set via CLI or UI, never committed.
- **Contexts:** values can differ for production, deploy-preview, branch-deploy and dev. Non-secret defaults may live in `netlify.toml` (`[context.deploy-preview.environment]`). Everything else lives in the UI or CLI.
- **Changes need a new deploy** to take effect in the build. Variable changes are not undone by a rollback.

Planned variables (all public, all optional):

| Name | Purpose | Default |
|---|---|---|
| `VITE_SHOE_SOURCE` | `api` \| `proxy` \| `local`: where the Play screen deals from | `api` |
| `VITE_SHOW_DEBUG` | show seed/shoe debug panel | `true` in deploy-preview, `false` in production |

## CLI cheat sheet (check `netlify <cmd> --help` before using: flags change between versions)

```bash
npx netlify-cli login               # or install globally: npm i -g netlify-cli
netlify link                        # connect this repo folder to the Netlify site
netlify status                      # which site/account am I linked to
netlify dev                         # local server with Functions, redirects, env vars
netlify dev --context deploy-preview  # use deploy-preview env values locally
netlify env:list                    # audit variables
netlify env:set VITE_SHOW_DEBUG true --context deploy-preview
netlify deploy                      # DRAFT deploy, unique URL; never production
netlify logs --source functions --function deck-proxy --since 1h
```

**Forbidden without Dr. Lee's approval via Ace:** `netlify deploy --prod`, `--prod-if-unlocked`, `--remote --prod`. See netlify-deploys.

Local dev alternative: with `@netlify/vite-plugin` installed, plain `npm run dev` (Vite) emulates Functions, Blobs and env vars. Prefer it for day-to-day frontend work. Use `netlify dev` when you need redirects and headers emulated too.

## Audit checklist

```
Env Audit:
- [ ] netlify env:list shows no secrets in VITE_* names
- [ ] grep -r "VITE_" src/ only references variables listed in the table above
- [ ] Production and deploy-preview values documented in docs/ops/netlify-runbook.md
- [ ] .env files are in .gitignore; .env.example lists names only
```

## Handoff
Variable names and meanings → Kai (architecture doc) and Nova/Dex (who read them). Audit result → Ace.
