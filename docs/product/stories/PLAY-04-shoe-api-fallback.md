# PLAY-04: Shoe from Deck of Cards API with LocalShoe fallback
_Priority: Must · Persona: Aspiring Counter · Status: ready_

**As** the Aspiring Counter, **I want** to play from a real multi-deck shoe that keeps working when the card API fails, **so that** practice is realistic and never gets stuck.

## Acceptance criteria
1. **Given** the API is reachable **When** a session starts **Then** a 6-deck shoe is created via the Deck of Cards API and card images come from the API.
2. **Given** any round **Then** the Play screen shows cards remaining in the shoe (number, e.g. "247 cards left"), updated after every card dealt.
3. **Given** the shoe passes the cut card (75% penetration) **When** the current round ends **Then** the shoe is reshuffled before the next deal and a visible, screen-reader-announced notice says "Shoe reshuffled"; cards remaining resets to 312.
4. **Edge:** **Given** the API fails (network error, timeout, HTTP error, `success:false`, expired deck) **When** creating or drawing **Then** play continues on LocalShoe without losing the current round, and a non-blocking notice says the offline shoe is in use.
5. **Given** a card image fails to load **Then** the card still shows its rank and suit as text.
6. **Given** `?shoe=local&seed=<n>` **Then** no API calls are made and the seeded LocalShoe deals.

## Rules / specs
- API behavior and pitfalls: docs/deck-of-cards-api.md; api-shoe-client skill - Dex
- Penetration: docs/strategy/rules-spec.md - Vance
- States/copy for errors: docs/ux/ - Juni

## Out of scope
- Choosing deck count in Play (preset only), retrying back to the API after fallback within the same session (nice-to-have)
