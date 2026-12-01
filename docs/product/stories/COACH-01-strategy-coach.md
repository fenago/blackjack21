# COACH-01: Strategy coach toggle
_Priority: Should · Persona: Aspiring Counter · Status: ready_

**As** the Aspiring Counter, **I want** an optional coach that shows the basic-strategy move and flags my mistakes, **so that** I learn the chart by playing.

## Acceptance criteria
1. **Given** the coach is off (default) **Then** no hint or mistake flag is shown.
2. **Given** the coach is on and it is my turn **Then** the recommended move from Vance's chart for the active preset is shown (e.g. "Basic strategy: Double").
3. **Given** the coach is on **When** I take an action different from the recommendation **Then** the action still happens (non-blocking) and a flag shows "Basic strategy says X", announced to screen readers.
4. **Given** the recommended move is not legal (e.g. Double when I have 3 cards) **Then** the hint shows the chart's fallback move per the rules spec (e.g. Hit).
5. **Given** the H17 preset **When** I hold soft 18 vs 2 **Then** the hint follows the H17 chart, not the S17 chart.
6. **Given** a session **Then** a counter shows correct / total decisions for the session.
7. The coach toggle state persists while navigating between Play and Lab in the same session.

## Rules / specs
- Charts: data/strategy/*.json and fallback codes - Vance
- Hint placement/motion: docs/ux/, docs/ui/ - Juni, Lumen

## Out of scope
- Count-based deviations (Illustrious 18), explanations beyond one line
