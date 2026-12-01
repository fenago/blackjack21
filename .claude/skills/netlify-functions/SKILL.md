---
name: netlify-functions
description: Builds and maintains Blackjack21's Netlify Functions (modern Request/Response API in TypeScript), above all the optional deck-proxy that forwards Deck of Cards API calls same-origin, never caches stateful deck calls, CDN-caches card images, applies timeouts, and passes errors through so the client can fall back to LocalShoe. Use when adding or changing a function in netlify/functions/, proxying the Deck of Cards API, setting function cache headers, or debugging function routing, timeouts or logs.
---

# Netlify Functions

Owner: Harbor (netlify-engineer). Architecture sign-off: Kai. Client integration: Dex (`ApiShoe`).

## Facts to design around
- Modern signature: `export default async (req: Request, context: Context) => Response`, plus `export const config: Config` with `path`. Install `@netlify/functions` for the types.
- Files live in `netlify/functions/` (`name.mts`, or `name/index.mts`).
- With a custom `path`, the function is ONLY reachable there (not at `/.netlify/functions/name`), and it runs even if a static file or the SPA redirect matches. Use `preferStatic: true` to invert that.
- Defaults: 1024 MB memory; **60 s synchronous limit (not configurable)**; 6 MB buffered request/response.
- CDN caching of responses is opt-in via `Netlify-CDN-Cache-Control`. The `durable` directive shares cached responses across edge nodes. Each new deploy invalidates the function response cache.

## deck-proxy: the one function we plan

Purpose: one origin for the app (simpler CSP), a timeout, and consistent errors. **Deck endpoints are stateful.** A draw changes the shoe, so they must never be cached or retried. Only card images are cacheable.

`netlify/functions/deck-proxy.mts`:

```ts
import type { Config, Context } from "@netlify/functions";

const UPSTREAM = "https://deckofcardsapi.com";
// Well under the 60 s platform limit; the client falls back to LocalShoe on timeout.
const UPSTREAM_TIMEOUT_MS = 8000;
// Only paths the app uses. deck_id is 12 lowercase alphanumerics.
const ALLOWED = [
  /^\/api\/deck\/new\/(shuffle\/|draw\/)?$/,
  /^\/api\/deck\/[a-z0-9]{12}\/(draw\/|shuffle\/)?$/,
  /^\/static\/img\/[A-Za-z0-9]+\.(png|svg)$/,
];

export default async (req: Request, _context: Context) => {
  const url = new URL(req.url);
  // /api/deck/... → upstream /api/deck/... ; /api/card-img/KS.png → upstream /static/img/KS.png
  const upstreamPath = url.pathname.startsWith("/api/card-img/")
    ? url.pathname.replace("/api/card-img/", "/static/img/")
    : url.pathname;

  if (!ALLOWED.some((re) => re.test(upstreamPath))) {
    return Response.json({ success: false, error: "Path not allowed" }, { status: 400 });
  }

  let upstream: Response;
  try {
    upstream = await fetch(UPSTREAM + upstreamPath + url.search, {
      signal: AbortSignal.timeout(UPSTREAM_TIMEOUT_MS),
    });
  } catch (err) {
    const timedOut = err instanceof DOMException && err.name === "TimeoutError";
    return Response.json(
      { success: false, error: timedOut ? "Upstream timeout" : "Upstream unavailable", fallback: "local-shoe" },
      { status: timedOut ? 504 : 502, headers: { "Cache-Control": "no-store" } },
    );
  }

  const isImage = upstreamPath.startsWith("/static/img/");
  const headers = new Headers({
    "Content-Type": upstream.headers.get("Content-Type") ?? "application/octet-stream",
    // Images never change: cache at the CDN (durable) and in the browser.
    // Deck state changes on every call: never cache.
    ...(isImage
      ? { "Netlify-CDN-Cache-Control": "public, durable, max-age=604800", "Cache-Control": "public, max-age=86400" }
      : { "Cache-Control": "no-store", "Netlify-CDN-Cache-Control": "no-store" }),
  });

  // Error passthrough: keep upstream status AND body (e.g. 404 {"success":false,"error":"Deck ID does not exist."},
  // or HTTP 200 with success:false). The client (ApiShoe) owns interpreting them — do not rewrite.
  return new Response(upstream.body, { status: upstream.status, headers });
};

export const config: Config = {
  path: ["/api/deck/*", "/api/card-img/*"],
  method: ["GET"],
};
```

Non-negotiables:
- **Never retry draws** (or any deck call) in the proxy. A retry after an unseen success double-draws cards.
- **Never add caching to `/api/deck/*`.** Two players would share one cached draw.
- If the proxy is enabled, tighten the CSP to `connect-src 'self'` and `img-src 'self' data:` (see security-headers), and point `ApiShoe` and card `image` URLs at `/api/...`.

## Test loop

```
Function Progress:
- [ ] Unit: call the default export with new Request(...) and a stubbed global fetch (vi.stubGlobal) → allowed path, 400 path, timeout → 504, network error → 502, upstream 404 passthrough
- [ ] Local: netlify dev (or Vite with @netlify/vite-plugin) → curl localhost/api/deck/new/shuffle/?deck_count=6
- [ ] Deploy Preview: same curl; then draw twice on one deck_id → remaining decreases each time (proves no caching)
- [ ] Image: curl -sI <preview>/api/card-img/KS.png → 200 image/png, cache headers present
- [ ] Logs: netlify logs --source functions --function deck-proxy --since 1h → no unexpected errors
```

## Handoff
Function URL contract and error shapes → Dex (ApiShoe client) and Kai. Failure scenarios → Vera (api-failure-testing).
