# 0002. ShoeProvider split: ApiShoe for Play, seeded LocalShoe for the Lab and tests

- Status: accepted
- Date: 2026-12-01
- Deciders: Kai, Dex; based on docs/blackjack-integration-notes.md

## Context
Dr. Lee wants Play to use the Deck of Cards API. That API shuffles without a seed (no reproducibility), costs one network round trip per draw, has no SLA, and its piles break with more than one deck. The Strategy Lab needs millions of reproducible hands, and tests need fixed card orders.

## Decision
We put one `ShoeProvider` interface (`src/types`) in front of two implementations: `ApiShoe` (Deck of Cards API; Play only) and `LocalShoe` (seeded sfc32 PRNG with Fisher-Yates; Lab, tests, `?shoe=local&seed=<n>` and the Play fallback). Both return cards in the exact API `Card` shape. The engine never calls a shoe: callers draw `RoundState.cardsNeeded` cards and feed them in. Hands and discards live in our own state; we never call the API's `/pile/` or `/return/` endpoints.

## Consequences
- Good: the engine and UI cannot tell the shoes apart; Lab runs and e2e tests are repeatable; the same seed gives every strategy the same shoes (paired comparisons).
- Good: Play survives an API outage by switching shoes (ADR 0006).
- Bad / trade-offs: Play results with ApiShoe are not reproducible, which is acceptable for interactive play. LocalShoe card images still point at deckofcardsapi.com static files, so card art needs the network even in fallback (the browser cache usually has them).
- Follow-ups: Dex implements both shoes plus `LocalShoe.fromCodes()` for rigged tests; Vera tests API failure paths with mocked fetch.
