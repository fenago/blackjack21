---
name: web-performance-hosting
description: Tunes how Netlify serves Blackjack21 for speed (immutable caching of hashed assets, index.html revalidation, card-image caching, bundle size budget) and runs Lighthouse checks against Deploy Previews. Use when the site feels slow, before a production release, when adding heavy assets such as WebGL backgrounds or fonts, or when setting cache headers.
---

# Web performance on Netlify

Owner: Harbor (netlify-engineer). Frontend performance (60 fps, code-splitting) belongs to Nova. Measurement gates belong to Vera (performance-testing). This skill covers the hosting side.

## Caching policy

| Resource | Header | Why |
|---|---|---|
| `/assets/*` (Vite hashed JS/CSS/images) | `Cache-Control: public, max-age=31536000, immutable` | filename changes when content changes |
| `/index.html` and SPA routes | Netlify default (`max-age=0, must-revalidate` in browser; CDN cache invalidated on every deploy) | users always get the latest deploy |
| Card images from deckofcardsapi.com | controlled by that host; if slow, serve via deck-proxy `/api/card-img/*` with durable CDN caching | 52 images × repeated plays |
| Card back image | consider copying `back.png` into `public/` | removes a third-party request from first paint |

Do not set long `max-age` on anything without a content hash. Netlify's atomic deploys invalidate its CDN on every deploy, but browsers keep what you told them to keep.

## Budgets (agree changes with Kai and Morgan)

| Metric (mobile Lighthouse, Deploy Preview) | Budget |
|---|---|
| Performance score | ≥ 85 |
| Largest Contentful Paint | ≤ 2.5 s |
| Cumulative Layout Shift | ≤ 0.1 |
| Initial JS (gzip) | ≤ 250 KB; WebGL/React Bits backgrounds lazy-loaded |

## Check

```bash
npm run build && du -sh dist/assets/*.js | sort -h      # spot heavy chunks
npx lighthouse "$PREVIEW_URL" --only-categories=performance,accessibility,best-practices \
  --output=json --output-path=docs/qa/reports/lighthouse-$(date +%F).json --chrome-flags="--headless --no-sandbox"
```

If Chrome isn't found, set `CHROME_PATH` to the installed Chromium binary.

```
Perf Hosting Progress:
- [ ] Hashed assets immutable; index.html not long-cached (curl -sI both)
- [ ] Lighthouse mobile run on the Deploy Preview, numbers vs budget
- [ ] Over budget → identify the asset (Lighthouse "largest network payloads") → owner: Nova (bundle) or Lumen (heavy visual) or Harbor (headers)
- [ ] Re-run after the fix; record before/after in the runbook
```

## Handoff
Lighthouse JSON and summary → Vera (she owns the pass/fail gate) and Ace.
