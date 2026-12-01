# LAB-02: Run the simulation in a Web Worker with live progress
_Priority: Must · Persona: Curious Strategist · Status: ready_

**As** the Curious Strategist, **I want** runs to happen in the background with progress and cancel, **so that** I can run 100k–1M hands without the page freezing.

## Acceptance criteria
1. **Given** a valid config **When** I press Run **Then** a progress indicator (percent and hands done) updates at least once per second until done.
2. **Given** a run in progress **Then** the UI stays responsive (theme toggle and Cancel react within 200 ms) and settings are locked.
3. **Given** a run in progress **When** I press Cancel **Then** the run stops within 1 s, no results are shown as final, and settings unlock.
4. **Given** 100k hands with one strategy on a typical laptop **Then** the run completes in ≤ 10 s and the worker's `done` message includes `elapsedMs`.
5. **Given** two or more strategies **Then** all strategies play the identical seeded card sequence (paired comparison) as far as the shoe order allows.
6. **Given** the same preset, strategies, hands and seed **When** I run twice **Then** every reported number is identical.
7. **Edge:** **Given** I navigate to Play during a run **When** I return to the Lab **Then** the run is either still progressing or has finished with results (not silently lost).

## Rules / specs
- Worker protocol, paired comparison: batch-simulation skill, docs/architecture/ - Kai, Dex

## Out of scope
- Running in a Netlify Function, background runs across reloads
