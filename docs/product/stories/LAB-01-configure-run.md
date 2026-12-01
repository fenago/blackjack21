# LAB-01: Configure a comparison run
_Priority: Must · Persona: Curious Strategist · Status: ready_

**As** the Curious Strategist, **I want** to pick rules, 2–4 strategies, hand count and seed, **so that** I can set up a fair experiment in under a minute.

## Acceptance criteria
1. **Given** the Lab opens **Then** defaults are: preset "6D S17 DAS 3:2", strategies Basic Strategy + Hi-Lo 1–8, 100k hands, a visible seed (editable number).
2. **Given** the preset selector **Then** exactly three options exist: 6D S17 DAS 3:2 (default), H17 variant, 6:5 variant, each with a one-line rule summary.
3. **Given** the strategy list (Basic Strategy flat, Hi-Lo 1–8 spread, Mimic the Dealer, Never Bust, Basic + Martingale) **When** fewer than 2 are selected **Then** Run is disabled with the message "Pick 2 to 4 strategies"; **When** 4 are selected **Then** the fifth cannot be selected.
4. **Given** hand options 10k / 100k / 1M **When** 1M is selected **Then** a note says the run may take longer.
5. **Given** an empty or non-integer seed **Then** Run is disabled and the field shows an error; a "Random seed" control fills a valid integer.
6. Every control is keyboard-operable and labelled.

## Rules / specs
- Preset definitions: docs/strategy/rules-spec.md - Vance
- Strategy definitions (Mimic, Never Bust, Martingale limits, Hi-Lo ramp): docs/strategy/ - Vance

## Out of scope
- Custom rules, custom bet ramps, saving configurations
