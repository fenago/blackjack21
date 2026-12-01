---
name: api-failure-testing
description: Tests how Blackjack21 behaves when the Deck of Cards API or the deck-proxy misbehaves, covering HTTP 200 with success false, 404 expired decks, short draws that still deal cards, non-JSON 500 pages, timeouts, network failure, slow responses and broken card images, and verifies the fallback to LocalShoe and clear user messaging. Use when testing ApiShoe or the deck-proxy function, after changes to API handling, or when a player reports a stuck or corrupted hand.
---

# API failure testing

Owner: Vera (qa-verification). API behavior reference: `docs/deck-of-cards-api.md`. Code under test: `src/shoe/` (ApiShoe, Dex) and the UI messaging (Nova, wording from Juni). Report format: `.claude/skills/e2e-testing/qa-report-template.md`.

## Scenarios (each needs a unit test AND an E2E test)

| ID | Inject | Expected behavior |
|---|---|---|
| AF-01 | 200 `{"success":false,"error":"..."}` | treated as failure (never trust the HTTP status alone) |
| AF-02 | 404 `Deck ID does not exist.` on draw | create a new shoe; current round voided or restarted per Juni's spec; user told plainly |
| AF-03 | draw count=3, response `success:false` with 1 card, `remaining:0` | dealt card NOT silently lost or double-used; shoe treated as exhausted → reshuffle |
| AF-04 | 500 HTML body (non-JSON) | parse failure handled; no crash; fallback |
| AF-05 | network error (`route.abort()`) | fall back to LocalShoe; banner "Offline deck in use" (Juni's wording) |
| AF-06 | 10 s delay | loading state shown within ~300 ms; timeout → fallback; no double-deal when the late response arrives |
| AF-07 | card image 404 | text fallback (rank + suit) still readable and announced |
| AF-08 | deck-proxy 502/504 `{fallback:"local-shoe"}` | same as AF-05 |
| AF-09 | API recovers after fallback | no mid-round switch; switching back only between rounds (if spec allows) |

## How to inject

Unit (Vitest): stub fetch.
```ts
vi.stubGlobal("fetch", vi.fn().mockResolvedValue(
  new Response(JSON.stringify({ success: false, error: "Deck ID does not exist." }), { status: 404 })));
```

E2E (Playwright): intercept before navigation.
```ts
await page.route("**/api/deck/**", (route) =>
  route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ success: false, error: "boom" }) }));
await page.route("**/api/deck/**", (route) => route.abort("internetdisconnected"));          // AF-05
await page.route("**/static/img/**", (route) => route.fulfill({ status: 404 }));              // AF-07
```
The pattern `**/api/deck/**` matches both the direct API and the proxy. Assert on visible state (banner, cards dealt, bankroll), not internals.

## Invariants to assert in every scenario
- Card conservation: no card appears twice in one round. In local mode, the hand + discard + shoe counts add up to the shoe size.
- Bankroll is never changed by a voided round.
- The UI never hangs: an action is available within 10 s, or a clear message is shown.
- No uncaught errors in the console.

## Loop

```
API Failure Progress:
- [ ] AF-01…AF-09 unit tests green
- [ ] AF-01…AF-09 E2E tests green (desktop-chromium minimum)
- [ ] Any failure → owner (Dex: ApiShoe logic; Nova: UI state; Harbor: proxy; Juni: missing message spec) → re-run all
```

## Handoff
Results → QA report "API failure" rows → Ace.
