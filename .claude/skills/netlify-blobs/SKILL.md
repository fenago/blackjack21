---
name: netlify-blobs
description: Designs and implements Netlify Blobs storage for Blackjack21's saved simulation results and shareable comparisons (store choice, key scheme, JSON shape, consistency, size limits, access through a Netlify Function). Use when saving, loading, listing or deleting simulation results, adding a share link for a Strategy Lab comparison, or choosing between site-wide and deploy-specific stores.
---

# Netlify Blobs (saved simulation results)

Owner: Harbor (netlify-engineer). Optional feature: build it only when Morgan's backlog includes "save/share results". Data shape is agreed with Kai and Dex.

## API essentials (`npm install @netlify/blobs`)
- `getStore(name)` / `getStore({ name, consistency: "strong" })`: a **site-wide** store, shared by all deploys and kept across new deploys and rollbacks.
- `getDeployStore(name)`: scoped to one deploy, rolls back with it. Required for build plugins and file-based uploads. **Not** for user data.
- `await store.setJSON(key, value, { metadata })`, `await store.get(key, { type: "json" })` (resolves `null` if missing), `getWithMetadata`, `delete(key)`, `list({ prefix })`.
- Consistency is **eventual** by default: new keys are visible immediately, updates and deletes propagate within 60 s. Read with `{ consistency: "strong" }` when a user must see their own just-saved result.
- Inside Functions, `siteID` and `token` are set automatically. Locally, use `netlify dev` or `@netlify/vite-plugin`.
- Limits: store name ≤ 64 bytes, key ≤ 600 bytes, object ≤ 5 GB.

## Decisions for this project
- Store: site-wide `getStore("sim-results")`. Saved results must survive redeploys and rollbacks.
- Key: `results/<shareId>`, where `shareId` is `crypto.randomUUID()`. Never derive keys from user input.
- Access only through a Function (`netlify/functions/results.mts`, paths `/api/results` and `/api/results/:id`). The browser never talks to Blobs directly.
- Results are **immutable once saved**: no update endpoint, so eventual consistency is harmless.
- Validate the payload size (e.g. reject > 256 KB) and shape before writing. Store summaries and bankroll-curve samples, not raw hand logs.

## Value shape (agree with Kai/Dex before coding)

```json
{
  "schemaVersion": 1,
  "createdAt": "ISO-8601",
  "rules": { "decks": 6, "dealerHitsSoft17": false, "doubleAfterSplit": true, "surrender": "none", "blackjackPays": 1.5 },
  "seed": 12345,
  "hands": 1000000,
  "strategies": [
    { "id": "basic", "evPerHand": -0.0041, "sdPerHand": 1.15, "ci95": [-0.0063, -0.0019], "bankrollSample": [0, -3, 2] }
  ]
}
```

## Sketch

```ts
import { getStore } from "@netlify/blobs";
const store = getStore("sim-results");
await store.setJSON(`results/${id}`, result, { metadata: { schemaVersion: 1 } });
const saved = await store.get(`results/${id}`, { type: "json", consistency: "strong" });
if (saved === null) return Response.json({ success: false, error: "Not found" }, { status: 404 });
```

## Checklist

```
Blobs Progress:
- [ ] Shape + schemaVersion agreed with Kai/Dex
- [ ] results function: POST validates size/shape → 201 {id}; GET /:id → 200 JSON or 404
- [ ] Local test via netlify dev; Deploy Preview test: save → reload share URL → same data
- [ ] Rollback check: older deploy can still read results (site-wide store)
- [ ] Runbook: store name, key scheme, how to delete a result (netlify blobs CLI — check current docs for the exact subcommands)
```

## Handoff
Endpoint contract → Dex/Nova. Test cases (save, missing id, oversize payload) → Vera.
