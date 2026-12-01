# 0004. Netlify-only hosting

- Status: accepted
- Date: 2026-12-01
- Deciders: Kai, Harbor; constraint set by Dr. Lee

## Context
Dr. Lee's rule is Netlify only: no other hosting, databases or servers. He deploys manually from GitHub `main`. The app has no secrets (the Deck of Cards API needs no key).

## Decision
We ship a static Vite build (`npm run build` -> `dist/`) served by Netlify with an SPA redirect (`/* /index.html 200`). Everything (engine, strategies, simulations) runs in the browser. Netlify Functions are optional and only for a future Deck of Cards API proxy; Netlify Blobs only for future saved results. Core play never depends on a Function.

## Consequences
- Good: no servers to run or pay for; Deploy Previews come for free; the app keeps working if every Function is down (LocalShoe fallback).
- Bad / trade-offs: no server-side persistence in the draft; anything secret would need a Function, and Vite exposes every `VITE_*` variable to the browser, so none may hold secrets.
- Follow-ups: Harbor writes `netlify.toml` (build command, publish `dist`, Node 22, SPA redirect, security headers that allow deckofcardsapi.com for `connect-src` and `img-src`, and `worker-src 'self'`).
