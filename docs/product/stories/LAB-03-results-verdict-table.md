# LAB-03: Results: verdict first, then numbers
_Priority: Must · Persona: Curious Strategist · Status: ready_

**As** the Curious Strategist, **I want** a plain-language verdict followed by EV ± 95% CI, house edge and SD, **so that** I know what the numbers mean without being a statistician.

## Acceptance criteria
1. **Given** a finished run **Then** the first thing shown is a one- or two-sentence verdict naming the best strategy and whether its lead over the others is statistically clear or within noise (CIs overlap).
2. **Given** results **Then** a comparison table lists per strategy: EV per hand (units of initial bet) ± 95% CI, house edge % (= -EV per unit wagered, per Vance), SD per hand, hands played, average bet, net result.
3. **Given** the default preset, Basic Strategy, 1M hands **Then** the house edge falls within Vance's benchmark tolerance (docs/strategy/benchmarks.md).
4. **Given** the 6:5 preset vs default with Basic Strategy and the same seed **Then** the 6:5 house edge is higher (worse for player).
5. **Given** any statistical term (EV, CI, SD, house edge) **Then** it has an accessible tooltip or inline explanation in plain language.
6. **Edge:** **Given** a 10k-hand run **Then** the verdict mentions that the sample is small and differences are likely noise when CIs overlap.
7. Verdict text never recommends real-money play; wording reviewed by Vance.
8. The results header shows the preset, hands and seed used.

## Rules / specs
- Statistics definitions: simulation-statistics, docs/strategy/benchmarks.md - Vance
- Results structure: data-storytelling-ux - Juni

## Out of scope
- Risk of ruin, export/share, saving results
