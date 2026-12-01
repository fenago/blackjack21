# Backlog
_Last updated 2026-12-01 by Morgan · Scope: first draft approved by Dr. Lee (via Ace)_

| Rank | ID | Story | MoSCoW | Value (1-5) | Effort (S/M/L) | Depends on | Status |
|---|---|---|---|---|---|---|---|
| 1 | PLAY-03 | Dealer plays and the round settles (engine core) | Must | 5 | M | Vance rules spec, Kai interfaces | ready |
| 2 | PLAY-02 | Hit, stand, double, split, surrender | Must | 5 | M | PLAY-03 engine | ready |
| 3 | LAB-02 | Run simulation in Web Worker with progress | Must | 5 | M | engine, LocalShoe, strategies | ready |
| 4 | LAB-03 | Results: verdict, EV ± CI, house edge, SD, table | Must | 5 | M | LAB-02, Vance benchmarks | ready |
| 5 | LAB-01 | Configure run (preset, 2–4 strategies, hands, seed) | Must | 5 | S | Vance strategy definitions | ready |
| 6 | PLAY-01 | Place chip bet and deal | Must | 5 | S | engine | ready |
| 7 | PLAY-04 | ApiShoe with LocalShoe fallback, cards left, reshuffle notice | Must | 4 | M | Kai ShoeProvider | ready |
| 8 | LAB-04 | Bankroll chart | Must | 4 | M | LAB-02 | ready |
| 9 | A11Y-01 | Accessible glass UI, dark + light, responsive | Must | 4 | M | Lumen tokens, Juni UX criteria | ready |
| 10 | OPS-01 | Disclaimer + Netlify-ready build | Must | 4 | S | Harbor netlify.toml | ready |
| 11 | COACH-01 | Strategy coach toggle | Should | 4 | S | Vance charts, PLAY-02 | ready |
| 12 | COACH-02 | Hi-Lo count display | Should | 3 | S | count engine, PLAY-04 | ready |

Notes
- Order follows the slice: engine + rules → Play → Lab → coach/count polish. Engine stories (PLAY-02/03) are ranked first because Lab and Play both depend on them.
- Correctness (PLAY-02/03, LAB-03 benchmark check) and accessibility (A11Y-01) are never cut.
- If time runs short: cut COACH-02 first, then COACH-01, then reduce LAB-04 to final-value bars. Do not add stories; trim inside them.

## Could (first draft polish, only if time allows)
- Theme and toggle persistence across reloads (localStorage)
- Retry ApiShoe after fallback within the session
- Late-surrender toggle in Lab presets (see decisions-needed D2)

## Later (not in first draft)
- Saving results (Netlify Blobs), sharing result links, accounts
- Illustrious 18 / Fab 4 deviations UI and deviation-aware Hi-Lo
- Insurance UI and count-based insurance
- Risk of ruin, multiple sample paths, distribution histograms
- KO / Omega II counts, custom bet ramps, custom rules editor
- Sounds, side bets, multiplayer

## Log
- 2026-12-01: Initial backlog from approved first-draft scope (Morgan).
