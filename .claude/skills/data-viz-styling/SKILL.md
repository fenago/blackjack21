---
name: data-viz-styling
description: Styles Strategy Lab charts (bankroll curves with sample paths and median, EV comparison bars with confidence intervals, distribution plots) for the glass UI in both themes, with a color-blind-safe series palette, direct labels and readable axes. Use when designing or reviewing any chart, graph, sparkline, legend, axis or stat tile in the Strategy Lab.
---

# Data visualization styling (Lumen)

Content and order come from data-storytelling-ux (Juni); statistical correctness from Vance.

## Charts in the PoC
| Chart | Form | Notes |
|---|---|---|
| Bankroll over hands | line: 20 thin sample paths (low opacity) + bold median per strategy | log x-axis optional for long runs |
| EV per hand by strategy | horizontal bars + 95% CI whiskers, zero line emphasized | sort by EV |
| Results stat tiles | big number + label + CI subtitle | tabular figures |
| Outcome mix | stacked bar (win/push/loss) | text labels on segments |

## Style rules
- Charts sit on **solid or glass-3** panels — never on thin glass over the animated background (legibility).
- Series palette (max 4 strategies), distinct for common color-vision deficiencies, verified on both themes:
  - S1 #60A5FA (blue) · S2 #F59E0B (amber) · S3 #A78BFA (violet) · S4 #2DD4BF (teal). Light theme: use the 600/700 shades of the same hues.
  - Run the palette through a color-blindness simulator before shipping; also distinguish series by line style (solid/dashed) or direct label.
- Direct labels at line ends instead of a legend where possible.
- Gridlines: 1px, text-secondary at ~15% opacity; zero line at 40%.
- Axis labels in plain language ("Bankroll (units)", "Hands played").
- Tooltips on hover/focus with exact numbers; keyboard-focusable data points or a data table fallback ("View as table").
- Animate draw-in per motion-visual-design; static under reduced motion.

## Checklist
```
- [ ] Both themes legible
- [ ] Palette checked for color blindness + non-color encoding
- [ ] CI shown wherever EV is shown
- [ ] Table fallback exists
```
Handoff: Nova (chart build — library choice confirmed with Kai), Vera.
