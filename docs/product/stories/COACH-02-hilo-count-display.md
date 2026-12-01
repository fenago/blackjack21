# COACH-02: Hi-Lo count display
_Priority: Should · Persona: Aspiring Counter · Status: ready_

**As** the Aspiring Counter, **I want** to show or hide the Hi-Lo running and true count, **so that** I can check my own counting.

## Acceptance criteria
1. **Given** the count display is off (default) **Then** no count is visible or announced.
2. **Given** it is on **When** cards are dealt face up **Then** the running count updates with Hi-Lo tags (2–6 = +1, 7–9 = 0, 10–A = -1).
3. **Given** the dealer hole card is face down **Then** it is not counted until revealed.
4. **Given** running count +6 with about 3 decks remaining **Then** the true count shows +2 (deck estimate and rounding per Vance's counting spec).
5. **Edge:** **Given** the shoe is reshuffled **Then** running and true count reset to 0.
6. **Given** seeded shoe `?shoe=local&seed=<n>` **Then** the displayed count matches the count computed independently from the dealt card sequence (Vera test).

## Rules / specs
- Tags, true count, rounding: docs/strategy/ (counting spec) - Vance

## Out of scope
- KO / Omega II, count-practice drills, bet suggestions in Play
