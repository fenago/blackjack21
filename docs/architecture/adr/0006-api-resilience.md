# 0006. Deck of Cards API resilience and LocalShoe fallback

- Status: accepted
- Date: 2026-12-01
- Deciders: Kai, Dex, Juni

## Context
The Deck of Cards API is a free hobby service with no SLA. It returns errors as HTTP 200 with `success:false`, 404 for expired decks, HTML on some 500s, and deals the remaining cards even when a draw is short.

## Decision
`ApiShoe` checks `success` on every response, wraps JSON parsing, times out at 5 s, retries twice (300 ms, 900 ms), recreates an expired deck silently, and after 3 failures in a session switches to a `LocalShoe` for the rest of the session. It reports `ShoeNotice` events through `onNotice` so the UI shows a calm, dismissible message. A hand in progress is finished with the new shoe; dealt cards are never changed. Errors are logged to the console with the `[ApiShoe]` prefix.

## Consequences
- Good: Play never gets stuck; the engine is unaware of the switch.
- Bad / trade-offs: after a fallback the shoe composition restarts (a fresh seeded shoe), so a Hi-Lo count resets; the UI says so in the notice.
- Follow-ups: Juni defines the notice copy (docs/ux/states.md); Vera runs api-failure-testing; Harbor may add a Netlify Function proxy later through `ApiShoeOptions.baseUrl` with no caller changes.
