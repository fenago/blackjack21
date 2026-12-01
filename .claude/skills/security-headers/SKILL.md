---
name: security-headers
description: Defines and verifies Blackjack21's HTTP security headers on Netlify, chiefly a Content-Security-Policy that allows Deck of Cards API calls and card images, Motion and Tailwind styles, Web Workers and any 21st.dev or React Bits components, plus HSTS, nosniff, referrer and permissions policies. Use when adding or changing headers, when the browser console shows CSP violations, when adding a third-party origin such as fonts, images or APIs, or when enabling the deck-proxy function.
---

# Security headers

Owner: Harbor (netlify-engineer). Headers live in `netlify.toml` (see netlify-config). This skill holds the reasoning and the verification loop.

## Baseline policy (direct API mode)

```
default-src 'self';
script-src 'self';
style-src 'self' 'unsafe-inline';
img-src 'self' data: https://deckofcardsapi.com;
connect-src 'self' https://deckofcardsapi.com;
worker-src 'self' blob:;
font-src 'self';
frame-ancestors 'none';
base-uri 'self';
form-action 'self';
object-src 'none'
```

Why each non-default entry exists:
- `img-src https://deckofcardsapi.com`: card PNG/SVG images (note the Ace of Diamonds is `aceDiamonds.png`, same host).
- `connect-src https://deckofcardsapi.com`: `fetch` to the API from `ApiShoe`.
- `style-src 'unsafe-inline'`: some animation and component code (React Bits, 21st.dev, shadcn patterns) injects `<style>` tags. Try removing it once the component manifest is final; keep it if anything breaks.
- `worker-src 'self' blob:`: the simulation Web Worker. Vite emits workers as files (`'self'`); `blob:` covers dev and inline-worker setups.
- `data:` in `img-src`: inline SVG and data-URI icons.

### Proxy mode (deck-proxy enabled)
Remove `https://deckofcardsapi.com` from both `img-src` and `connect-src`. Everything is same-origin via `/api/...`.

### Adding an origin
Each new origin (Google Fonts, a CDN, analytics) needs: a reason in this file, the narrowest directive (`font-src https://fonts.gstatic.com`, `style-src https://fonts.googleapis.com`), and approval from Kai. Prefer self-hosting fonts.

## Other headers

| Header | Value |
|---|---|
| `Strict-Transport-Security` | `max-age=31536000` |
| `X-Content-Type-Options` | `nosniff` |
| `Referrer-Policy` | `strict-origin-when-cross-origin` |
| `Permissions-Policy` | `camera=(), microphone=(), geolocation=(), payment=()` |

`frame-ancestors 'none'` replaces `X-Frame-Options`.

## Verify → fix → repeat

```
Header Progress:
- [ ] curl -sI <preview>/ | grep -i -E "content-security|strict-transport|nosniff|referrer|permissions"
- [ ] Open the preview in Chromium with DevTools console: play a full hand, open the Lab, run a simulation → zero CSP violation messages
- [ ] If Netlify's preview toolbar or any platform-injected script is blocked on Deploy Previews, check current Netlify docs before loosening production CSP (context-specific headers need a _headers file)
- [ ] Optional: paste the URL into an online header scanner; target grade A
- [ ] Any violation → narrowest fix → redeploy preview → re-run the whole list
```

Playwright check (for Vera's suite): listen to `page.on('console')` and fail on messages containing `Content Security Policy`.

## Handoff
Policy changes → Kai (approval) and Vera (re-run E2E). Record the final policy in `docs/ops/netlify-runbook.md`.
