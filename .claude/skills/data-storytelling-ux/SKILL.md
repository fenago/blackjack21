---
name: data-storytelling-ux
description: Makes Strategy Lab results understandable to non-statisticians by structuring them as verdict, evidence, then detail, with plain-language explanations of expected value, standard deviation, confidence intervals, hands simulated and risk of ruin. Use when designing results screens, comparison views, chart narratives, statistic labels, tooltips for statistical terms, or deciding which numbers to show first.
---

# Data storytelling UX (Juni)

Numbers and their meaning come from Vance (simulation-statistics); Juni decides order, wording and emphasis; Lumen styles the charts (data-viz-styling).

## Results hierarchy (always this order)
1. **Verdict (one sentence):** "Hi-Lo with a 1–8 spread earned **+0.9%** per hand; Basic Strategy lost **−0.5%**."
2. **Confidence statement:** "With 1,000,000 hands, we're 95% sure the difference is between +1.2% and +1.6%." If the interval crosses zero: "Not enough hands to tell these apart — try 10× more."
3. **Key numbers (max 4 cards):** EV per hand, EV per 100 hands in units, risk of ruin, hands simulated.
4. **Charts:** bankroll curve (sample paths + median), EV bars with confidence intervals.
5. **Details (collapsed):** standard deviation, win/loss/push %, doubles/splits frequency, rules and seed.

## Plain-language glossary (use in tooltips)
| Term | Say |
|---|---|
| Expected value (EV) | Average money won or lost per hand, as a % of your bet |
| Standard deviation | How much results swing from hand to hand |
| 95% confidence interval | The range the true EV is very likely in |
| Risk of ruin | Chance of losing your whole bankroll before you stop |
| House edge | The casino's long-run advantage (= negative EV) |

## Rules
- Always show sign and unit (+0.42% / −0.50%), and the number of hands next to any EV.
- Never declare a winner when confidence intervals overlap; say "too close to call".
- Explain at the moment of confusion (tooltip on the number), not in a manual.
- Educational framing: winning simulations do not guarantee real-world results — include one line on the results view.

Handoff: Vance (verify every statement template), Lumen (charts), Nova (build), Vera (copy correctness checks).
