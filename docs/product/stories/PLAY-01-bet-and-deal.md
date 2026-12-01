# PLAY-01: Place a bet with chips and deal
_Priority: Must · Persona: Aspiring Counter · Status: ready_

**As** the Aspiring Counter, **I want** to place a chip bet and deal a round, **so that** I can practice real decisions against the dealer.

## Acceptance criteria
1. **Given** a new session **When** the Play screen loads **Then** the bankroll shows the starting amount (see decisions-needed D3) and the Deal button is disabled until a bet is placed.
2. **Given** bankroll 1,000 **When** I tap chips 25 and 10 **Then** the bet shows 35 and Deal is enabled; a Clear control resets the bet to 0.
3. **Given** a bet that would exceed the bankroll or the table maximum **When** I tap a chip **Then** the bet does not change and a message explains why.
4. **Given** a valid bet **When** I press Deal **Then** the player gets two face-up cards and the dealer one up card and one hole card face down, and the bet is deducted from the bankroll.
5. **Given** `?shoe=local&seed=42` **When** I deal twice in two fresh sessions **Then** the same cards appear in the same order.
6. **Edge:** **Given** the player is dealt a blackjack **When** the deal completes **Then** the round goes straight to dealer peek/settlement with no action buttons enabled.

## Rules / specs
- Rules: docs/strategy/rules-spec.md (dealing, blackjack, table limits) - Vance
- Flow: docs/ux/ (Play flow, states) - Juni
- Keyboard: chips and Deal reachable and operable by keyboard

## Out of scope
- Side bets, multiple player seats, rebet/auto-bet
