# PLAY-02: Hit, stand, double, split, surrender
_Priority: Must · Persona: Aspiring Counter · Status: ready_

**As** the Aspiring Counter, **I want** every legal blackjack action available (and only legal ones), **so that** I can practice the full strategy, not a simplified one.

## Acceptance criteria
1. **Given** a dealt hand **When** actions are shown **Then** only actions the engine reports as legal are enabled; illegal ones are hidden or disabled with an accessible reason.
2. **Given** hard 11 on the first two cards and enough bankroll **When** I press Double **Then** the bet doubles, I receive exactly one card, and the hand ends.
3. **Given** a pair of 8s **When** I press Split **Then** two hands are created, each with the original bet, each receives a second card, and the active hand is clearly indicated.
4. **Edge:** **Given** a pair of aces **When** I split **Then** each hand receives exactly one card and no further action (per rules spec); a 21 on a split ace pays as 21, not blackjack.
5. **Given** the default preset (no surrender) **When** the hand is dealt **Then** no Surrender button is offered. **Given** a preset that allows surrender **When** I have my first two cards **Then** Surrender is offered and returns half the bet.
6. **Given** the bankroll cannot cover the extra bet **When** a double or split would otherwise be legal **Then** that action is disabled with a reason.
7. **Given** a hand total over 21 **When** I hit **Then** the hand is marked bust and play moves to the next hand or the dealer.
8. **Given** the Play screen **When** I use only the keyboard **Then** H, S, D, P, R trigger Hit, Stand, Double, Split, Surrender (when legal).

## Rules / specs
- Legality and split limits: docs/strategy/rules-spec.md (split to 4, no resplit aces, DAS) - Vance
- State machine: game-state-machine (Kai/Dex)

## Out of scope
- Insurance UI (declined by default), deviations
