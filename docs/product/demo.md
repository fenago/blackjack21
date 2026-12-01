# Demo: Blackjack21 first draft  (target 6 minutes)
**Audience:** Dr. Lee (and guests) · **URL:** Netlify site deployed from `main` (or Deploy Preview) · **Presenter:** Dr. Lee
_Status: draft proposal pending Dr. Lee approval_

| Step | Time | Action | What the audience should notice | Story |
|---|---|---|---|---|
| 1 | 0:00 | Hook: "Does card counting, or Martingale, actually beat blackjack? Let's test it." Open the app. | Dark glass UI, disclaimer visible | OPS-01, A11Y-01 |
| 2 | 0:30 | Play: tap chips (25), Deal, play a hand to settlement | Real cards from the API, cards-left counter, bankroll updates | PLAY-01, PLAY-03, PLAY-04 |
| 3 | 1:15 | Turn on Coach; take a deliberately wrong move | Hint shows the chart move; mistake flagged, play continues | COACH-01 |
| 4 | 1:45 | Double on 11 or split a pair (use seeded URL so it is guaranteed) | Correct legal actions; split hands settle separately | PLAY-02 |
| 5 | 2:15 | Turn on Hi-Lo count | Running and true count update with each card | COACH-02 |
| 6 | 2:45 | Lab: default preset; select Basic, Hi-Lo 1–8, Basic + Martingale, Never Bust; 100k hands; seed 21; Run | Live progress, UI stays responsive | LAB-01, LAB-02 |
| 7 | 3:30 | Results: read the verdict aloud, then the table | Verdict first; EV ± 95% CI; Martingale does not beat Basic; Never Bust worse | LAB-03 |
| 8 | 4:30 | Bankroll chart | Martingale's drawdowns; Hi-Lo's slow drift | LAB-04 |
| 9 | 5:00 | Switch to 6:5 preset, same seed, Run Basic vs Hi-Lo | House edge jumps: rules matter more than betting systems | LAB-03 |
| 10 | 5:30 | Close: toggle light theme; "Next: saved results, deviations" | Polish; backlog Later | A11Y-01 |

## Pre-set data
- Play: `?shoe=local&seed=<n>` where seed `n` gives a double or split in the first 3 hands (Vera/Dex to find and record it here).
- Lab: seed 21, 100k hands, default preset. Vance confirms the verdict wording and that the result is representative (not a lucky seed).

## Fallbacks
- API down → LocalShoe notice appears; say "it falls back automatically, by design".
- Slow device → use 10k hands for step 6 (verdict will mention the small sample).
- Anything broken → backup screenshots of steps 7–9 saved in docs/qa/.

## Pre-demo checklist
- [ ] Vera's latest QA report is PASS on the demo URL
- [ ] Seeds/settings pre-tested; results screenshots saved as backup
- [ ] Works on the presenting device and screen size; reduced motion off
- [ ] Disclaimer visible ("Educational simulator, no real money")
- [ ] Dry run completed within 6 minutes
