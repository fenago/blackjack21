---
name: netlify-constraints
description: Keeps Blackjack21 architecture inside what Netlify can host - a static Vite build, optional Netlify Functions and Edge Functions, Netlify Blobs, redirects and headers - and flags designs that need anything else. Use when deciding browser versus server placement, considering a backend, storage, scheduled jobs or long-running work, or reviewing a design for Netlify fit.
---

# Netlify Constraints (Kai)

Dr. Lee's rule: **Netlify only.** No other hosting, databases, or servers.

## Placement decisions
| Need | Put it | Why |
|---|---|---|
| UI, engine, strategies | Static bundle (browser) | Free, fast, no cold starts |
| 100k+ hand simulations | Web Worker in the browser | Functions have execution time limits; the user's CPU is free |
| Deck of Cards API calls | Browser directly (CORS is open) | Simplest path |
| API proxy / caching (only if the API is unreliable) | Netlify Function | Hides flakiness, one origin |
| Saved / shareable sim results (later) | Netlify Blobs via a Function | Netlify-native key-value storage |
| Secrets | Netlify environment variables, Functions only | Never in the bundle |

## Red flags to reject
- Anything needing an always-on server, websockets server, or external database.
- Running simulations inside a Function (time limits; check the current limits in Netlify docs before relying on any duration).
- Client-side env vars holding secrets (Vite exposes `VITE_*` to the browser).

## Review checklist
```
Netlify fit:
- [ ] Builds with `npm run build` to a static `dist/`
- [ ] SPA routing covered by a `/* -> /index.html 200` redirect
- [ ] Any server code lives in netlify/functions/ and is optional for core play
- [ ] App still works if every Function is down (LocalShoe fallback)
- [ ] No secrets reach the client bundle
```

Handoff: placement decisions -> Harbor (netlify-config, netlify-functions) and an ADR (decision-records).
