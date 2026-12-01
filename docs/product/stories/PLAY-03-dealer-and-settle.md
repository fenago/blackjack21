# PLAY-03: Dealer plays and the round settles
_Priority: Must · Persona: Curious Strategist · Status: ready_

**As** the Curious Strategist, **I want** the dealer to play by the table rules and every hand to settle correctly, **so that** I can trust the bankroll.

## Acceptance criteria
1. **Given** all player hands are finished **When** at least one is not bust **Then** the hole card is revealed and the dealer draws according to the preset (S17 or H17) and stops.
2. **Given** all player hands bust **When** play ends **Then** the hand settles as a loss (hole card revealed) without the dealer drawing further cards.
3. **Given** a settled round **Then** each hand shows Win / Lose / Push / Blackjack / Surrender, and the bankroll change equals the sum of payouts per the rules spec.
4. **Given** the default preset **When** the player has a natural blackjack and the dealer does not **Then** the payout is 3:2 (bet 10 returns 25 total). **Given** the 6:5 preset **Then** bet 10 returns 22.
5. **Edge (peek):** **Given** dealer shows an ace or ten-value card and has blackjack **When** the deal completes **Then** the dealer reveals blackjack immediately, the player is not offered actions, and only the original bet is lost (or pushed against a player blackjack).
6. **Given** the dealer shows an ace **Then** no insurance prompt appears (insurance is declined by default).
7. **Given** the round has settled **When** I press New hand / place a bet **Then** the table clears and betting resumes; the bankroll persists for the session.
8. **Edge:** **Given** the bankroll is below the table minimum **Then** a "Reset bankroll" action is offered.

## Rules / specs
- Settlement, peek, payouts, S17/H17: docs/strategy/rules-spec.md - Vance

## Out of scope
- Insurance and even money offers, persistence across reloads
