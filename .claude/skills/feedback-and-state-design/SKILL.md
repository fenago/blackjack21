---
name: feedback-and-state-design
description: Inventories and designs every UI state for Blackjack21 (idle, loading, empty, partial, error, success, disabled, offline and in-progress) including Deck of Cards API failures, expired decks, short shoes and simulation cancellation, and writes docs/ux/states.md. Use when designing loading spinners or skeletons, empty screens, error messages, fallbacks, toasts, disabled buttons, or when asked "what happens if…".
---

# Feedback and state design (Juni)

Output: `docs/ux/states.md` — a state inventory per screen plus copy.

## State inventory template
| Screen / component | State | Trigger | What the user sees | Primary action | Copy |
|---|---|---|---|---|---|
| Play table | loading-deal | Deal tapped, API pending | Face-down cards animate in (optimistic) | none (wait ≤ 1 s) | — |
| Play table | api-slow | API > 3 s | Toast, switch to built-in shoe | Retry | "Card service is slow — switched to the built-in shoe." |

## States Blackjack21 must cover (from the API research in docs/)
- **Deck expired (HTTP 404, "Deck ID does not exist")** → silently create a new shoe; tell the user "New shoe shuffled."
- **Short draw** (`success: false` but partial cards) → treat as reshuffle point; never show a half-dealt hand without explanation.
- **Errors that come back as HTTP 200** → the UI never trusts a 200 alone (Dex handles; Juni designs the message).
- **API down / offline** → Play continues on the local shoe with a small "Offline shoe" badge; card images fall back to locally bundled art or a styled text card.
- **Reshuffle at cut card** → brief "Shuffling…" moment between hands, never mid-hand.
- **Lab:** idle (preset suggested), running (progress, cancel), cancelled (partial results labelled as partial), complete, failed (worker error → retry with smaller run).
- **Bankroll empty** → friendly reset ("Reset bankroll to 1,000"), no shaming.

## Copy rules
- Say what happened, what we did about it, and what the user can do — in that order, ≤ 2 short sentences.
- No raw error codes or stack traces in the main message (details behind "Details").
- Never blame the user. Never use alarming red for recoverable states; reserve danger color for destructive actions.

## Checklist
```
- [ ] Every screen has idle, loading, empty, error, success states
- [ ] Every API failure mode in docs/deck-of-cards-api.md#errors has a state
- [ ] Every state has copy and a primary action
- [ ] Disabled controls explain why
```
Handoff: Lumen (state visuals), Nova (implementation), Vera (api-failure-testing).
