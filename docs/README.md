# Research docs: Deck of Cards API for a Blackjack strategy lab

Research completed 2026-12-01, before writing any game code.

| Doc | What's in it |
|---|---|
| [deck-of-cards-api.md](deck-of-cards-api.md) | Full API reference: every endpoint, its parameters, response shapes, error cases, and some behavior that isn't documented (taken from the server source code) |
| [blackjack-integration-notes.md](blackjack-integration-notes.md) | How the API maps onto blackjack, the problems to plan around, and a recommended architecture for trying out strategies |
| [agents/](agents/README.md) | **The agent team (11 roles) and their skills** for building the proof of concept. Documentation only; the agents haven't been built yet |
| [agents/skills-catalog.md](agents/skills-catalog.md) | Every skill, grouped by owning agent |
| [sample-responses/](sample-responses/) | Real JSON returned by the live API, kept for fixtures and tests |

## TL;DR

- **Free, no key, no sign-up, CORS open (`Access-Control-Allow-Origin: *`)**, so it can be called straight from a browser.
- Supports **1 to 20 decks per shoe** (`deck_count`). A standard 6-deck or 8-deck blackjack shoe works out of the box.
- **Piles (hands, discard tray) do not work with multi-deck shoes.** For blackjack, keep hands and the discard pile in our own code and use the API only as the shoe.
- **The API is the wrong tool for large simulations.** One HTTP round-trip per draw makes millions of hands slow and rude to a free service. Plan: use the API for the *playable* game, and use a local shoe engine with the same card format for *Monte Carlo strategy experiments*. The API is open source under the MIT license (Django), so we can also self-host it.

## Sources

- Official docs: https://deckofcardsapi.com/
- Source code (MIT): https://github.com/crobertsbmw/deckofcards (checked: `deck/views.py`, `deck/urls.py`, `deck/models.py`, latest commit Jul 8, 2025)
- Live call made during research: `GET /api/deck/new/draw/?count=3` returned 200 (see `sample-responses/`)
