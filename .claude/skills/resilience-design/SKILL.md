---
name: resilience-design
description: Designs how Blackjack21 survives failures of the free Deck of Cards API - success-flag checks, expired decks, short draws, timeouts, retries, and automatic fallback from ApiShoe to LocalShoe - plus storage failures. Use when designing ApiShoe, error handling, offline behavior, or any feature that depends on the network.
---

# Resilience Design (Kai)

The Deck of Cards API is a free hobby service with no SLA. Play must keep working when it doesn't. API specifics: skill `deck-of-cards-api`.

## Failure modes and responses
| Failure | Detection | Response |
|---|---|---|
| Network error / timeout | fetch rejects or exceeds ~5 s | Retry up to 2x with backoff (300 ms, 900 ms), then fall back |
| HTTP 200 with `success:false` | check `success` on every response | Treat as failure; never trust `cards` blindly |
| Short draw | `cards.length < n` | Return drawn cards to accounting, reshuffle, redraw |
| Deck expired (404) | status 404 / "Deck ID does not exist." | Create a new shoe silently, tell UI "new shoe" |
| Non-JSON (500 HTML) | JSON parse fails | Treat as failure |
| Repeated failures | 3 failures in a session | Switch to `LocalShoe` for the rest of the session; show a calm, dismissible notice |
| localStorage blocked | access throws | Use in-memory defaults |

## Design rules
- The fallback is invisible to the engine: both shoes implement `ShoeProvider`.
- Never fall back mid-hand in a way that changes already dealt cards; finish the hand with the new shoe.
- Every failure produces a user-visible state defined by Juni (no silent spinner).
- Log failures to the console with a clear prefix (`[ApiShoe]`) for debugging.

Handoff: rules -> Dex (api-shoe-client), Juni (error states), Vera (api-failure-testing).
