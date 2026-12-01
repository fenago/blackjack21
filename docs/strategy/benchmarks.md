# Blackjack21 benchmarks (first draft)

Owner: Vance (blackjack-strategist). Consumers: Vera (statistical-verification), Dex (batch-simulation smoke tests), Morgan/Nova (what "expected" looks like in the Lab).

> Educational simulator only. These numbers describe a model game; they are not advice for real-money play.

Conventions: unit = 1 base bet. EV per round = mean net result per round (all hands of a round summed). House edge (HE) = -EV per round for flat-bet strategies. Rules ids refer to `docs/strategy/rules-spec.md` section 1. Every number is labelled **published** (quoted from a source), **derived** (published figures combined additively), or **estimate** (my reasoning, no direct source; to be replaced by a reviewed simulation result).

## 1. Basic strategy, flat bet (graded)

| Rules id | RulesConfig diff from default | Expected HE | Class | delta (benchmark uncertainty) | Source |
|---|---|---|---|---|---|
| `6d-s17-das-32` | none | 0.40% (EV -0.004026) | published | 0.03 pp | Wizard of Odds house-edge calculator value as quoted by trainblackjack.app "Blackjack House Edge"; consistent with WoO rule-variation table |
| `6d-h17-das-32` | dealerHitsSoft17: true | approx. 0.62% | derived: 0.40 + 0.22 (H17) | 0.06 pp | WoO "Blackjack Rule Variations" (H17 = -0.22%) |
| `6d-s17-das-65` | blackjackPays: 1.2 | approx. 1.79% | derived: 0.40 + 1.39 (6:5) | 0.06 pp | WoO "Blackjack Rule Variations" (6:5 = -1.39%) |
| `6d-s17-das-ls-32` | surrender: 'late' | approx. 0.33% | derived: 0.40 - 0.07 (late surrender) | 0.06 pp | WoO "Blackjack Rule Variations" (late surrender vs 10 = +0.07%), as recorded in `.claude/skills/known-benchmarks`; secondary sources agree on +0.07 to +0.08% for 6 decks (casino.org, Hard Rock Bet "Blackjack odds"). Also the Play table default rules. |

Late-surrender row notes:
- Pass band at 10M rounds: |HE - 0.33%| <= halfWidth + 0.06 pp, i.e. about +/-0.13 pp (same as the other derived rows). The run cannot separate 0.33% from 0.40% at 1M rounds; grade it with a **paired** run against `6d-s17-das-32` on the same seeds: expected gain +0.07 pp, PASS if the 95% CI of the paired difference contains +0.07 and excludes 0 (cards stay identical until the first surrender, so the paired CI is tight).
- Exact check: surrender frequency should be about 4-5% of rounds (hard 16 vs 9/10/A and 15 vs 10 off the top), every surrendered round settles at exactly -0.5. Estimate, report only.
- Chart check (S17 LS): the S17 chart surrenders hard 16 vs 9, 10, A and hard 15 vs 10 only; 8,8 splits (never surrenders); no soft or 17 surrenders. This matches the WoO 4-8 deck S17 strategy ("surrender 16 (but not 8,8) vs 9, 10, A; surrender 15 vs 10"); the extra cells (15 vs A, 17 vs A, 8,8 vs A) belong to H17 only. Verified in `data/strategy/multi-deck-s17-das.json`.
- Verification status: wizardofodds.com is not reachable from the sandbox (DNS blocked), so the -0.07 pp was confirmed via the project skill and secondary search results, not the primary page. Re-check when the domain is allowed.

Cross-check on the 6:5 row (computed here): the payout loss is 0.3 x P(player natural, dealer no natural). With 6 decks P(player natural) = 2 x (24/312) x (96/311) = 4.75%, and P(dealer also natural | player natural) is about 4.6%, so the cost is about 0.3 x 4.75% x 0.954 = 1.36 pp, within the 0.06 pp delta of the published 1.39.

Reference SD per round, flat basic strategy: **1.14-1.15 units** (with late surrender expect the low end, about 1.14) (WoO variance appendix: variance 1.303, SD 1.142 for 6D S17 DAS LS RSA; without surrender it is slightly higher, about 1.15). Use the **measured** SD in the tolerance rule below, not this reference; Vera should flag a measured SD outside 1.12-1.17 for basic-flat as suspicious (payout or doubling bug).

## 2. Alternative playing strategies, flat bet

| Strategy | Rules id | Expected HE | Class | delta | Graded? | Source / note |
|---|---|---|---|---|---|---|
| `never-bust` | `6d-s17-das-32` | 3.91% | published (different rules) | 0.25 pp | yes | Wizard of Odds, "Blackjack - General Questions" (Ask the Wizard): never hit a hard 12+, otherwise basic strategy, Atlantic City rules (S17, DAS, baseline basic-strategy HE 0.43%). Our 6-deck baseline is 0.03 pp better, inside delta. |
| `mimic-dealer` | `6d-s17-das-32` | 5.48% | published (different rules) | 0.25 pp | yes | Same WoO page: hit 16 or less, stand 17+ (including soft 17), never double or split. Brief's 5.5-5.7% range: WoO gives 5.48%; urbino.net's independent rough analysis gives about 5.5%. |
| `never-bust` | `6d-h17-das-32` | approx. 4.0-4.2% | estimate | n/a | report only | No source. Expect roughly the H17 penalty on top of 3.91%. |
| `mimic-dealer` | `6d-h17-das-32` | approx. 5.5-6.0% | estimate | n/a | report only | No source. Player also hits soft 17 (matches table). |
| `never-bust` | `6d-s17-das-65` | approx. 5.3% | estimate | n/a | report only | 3.91 + about 1.36-1.39 (natural frequency is strategy-independent). |
| `mimic-dealer` | `6d-s17-das-65` | approx. 6.8-6.9% | estimate | n/a | report only | 5.48 + about 1.36-1.39. |
| `never-bust` | `6d-s17-das-ls-32` | approx. 3.85-3.90% | estimate | n/a | report only | Surrenders the chart's R cells instead of standing them (16 vs 9/10/A, 15 vs 10), a small gain on 3.91%. |
| `mimic-dealer` | `6d-s17-das-ls-32` | identical to its `6d-s17-das-32` result | exact | 0 | yes (invariant I-5) | Never surrenders, so every decision and card is the same as without surrender. |

Verification note: wizardofodds.com is not reachable from the team's sandbox. The 3.91% / 5.48% figures and the strategy definitions were confirmed through web search of that page (and corroborated: wifitalents.com quotes 3.91% for Never Bust; basketballinsiders.com quotes about 4%). A Cornell course page reports about 6% for a "never bust" variant that does not double or split, which is a different strategy. Action for Ace: when the domain is allowed, I re-read the primary page and confirm the exact rule set. Until then the 0.25 pp delta covers rule-set differences.

Expected SD per round: lower than basic (no or fewer doubles/splits). Estimate 1.00-1.10 units for mimic-dealer, 1.05-1.12 for never-bust. Report only.

## 3. Hi-Lo with a 1-8 spread (`hilo-1-8`, `6d-s17-das-32`, 75% penetration, play all, no deviations, no insurance)

| Metric | Expected | Class |
|---|---|---|
| EV per round | +0.2% to +0.8% of a base unit | estimate |
| EV per unit wagered | +0.1% to +0.5% | estimate |
| Average bet | 1.3-1.9 units | estimate |
| SD per round | 2.3-3.3 units | estimate (measure; grows with bet spread) |

Basis: the closest published figure is Arnold Snyder's Blackjack Forum simulation (200M hands, 6-deck Atlantic City game, Hi-Lo with Wong's indices, 1-8 spread, play all): **+0.50%** (excerpt quoted on lasvegasadvisor.com, "Beat the 6-Deck Game"; the exact rules, penetration and whether the figure is per initial bet or per unit wagered are not stated). Our draft uses no index plays, which costs part of that gain, so I centre the estimate slightly lower, with a wide band. Rule-of-thumb cross-check (`bet-spread-design`): player edge is about -0.40% + 0.5% x TC; with roughly 15-20% of rounds at TC >= +2 and bets 2-8 units there, the weighted result is a small positive number of this size.

The first reviewed 10M-round result replaces this estimate (I review it before it is published as a benchmark).

## 4. Basic + Martingale (`basic-martingale`)

- **EV per unit wagered = basic-flat's EV per unit wagered** (about -0.40% on the default rules). This is the key teaching point: a progression rearranges when you lose; it does not change how much you lose per unit bet.
- EV per round (units) = about -0.40% x average bet; average bet is much larger than 1 and must be measured.
- Busted progressions (estimate): a decisive round is lost about 54% of the time (approx. 49% loss, 42% win, 9% push per round for basic strategy; commonly quoted Wizard of Odds proportions, not re-verified here). With tableMax 500 the progression busts after 9 consecutive losses, about 0.54^9 = 0.4% of progressions (about 1 in 250-300), costing 511 units against +1 unit for a normal series. Report only.

## 5. Exact invariants (must hold, no statistics needed)

- **I-1 (same cards):** `hilo-1-8` and `basic-martingale` make exactly the same playing decisions as `basic-flat`. On the same seed and rules, with an **unlimited bankroll** (so no double/split is ever refused), every round deals identical cards, and `result_i(strategy) = bet_i x result_i(basic-flat)` (compare with tolerance 1e-9). Requires that bet selection never consumes shoe randomness.
- **I-2:** `mimic-dealer` never doubles, splits or surrenders: amount wagered = initial bet every round.
- **I-3:** `never-bust` never busts a player hand (every possible hit or double is on hard <= 11 or a soft total).
- **I-5:** `mimic-dealer` on `6d-s17-das-ls-32` and on `6d-s17-das-32`, same seed: identical per-round results (it never surrenders). Any strategy's surrendered hand settles at exactly -0.5 x initial bet.
- **I-4:** across all strategies on the same rules, the natural frequency per round agrees within statistical noise (it is strategy-independent).

## 6. Pass/fail tolerance rule (graded rows in sections 1-2)

For a run of `n` rounds with measured SD `s`:

```
halfWidth = 1.96 * s / sqrt(n)
PASS if |simulated HE - expected HE| <= halfWidth + delta
```

with `delta` from the tables (0.03 pp published, 0.06 pp derived, 0.25 pp published-for-different-rules). The delta covers rule/deck differences, the cut-card effect and total-dependent vs composition-dependent strategy.

- Benchmark gate: **n >= 10,000,000 rounds, fixed seed, unlimited bankroll.** With s = 1.15: halfWidth = 0.071 pp, so the published row passes within about 0.10 pp and derived rows within about 0.13 pp (matches `known-benchmarks`).
- Quick smoke test (n = 1,000,000): same formula, halfWidth about 0.23 pp. A smoke test can catch gross bugs but cannot grade fine rule effects (100k rounds cannot tell 0.4% from 0.6%).
- On FAIL: rerun with a second seed. Two failures = engine bug. Check first: 3:2/6:5 payout, doubled stakes, S17/H17 dealer logic, split-ace handling, blackjack-after-split paying 1:1, deal order.

Hi-Lo and Martingale grading:

- `hilo-1-8`: graded by invariant I-1 plus a paired comparison with `basic-flat` on the same seeds: `d_i = result_i(hilo) - result_i(basic-flat)`; PASS if `mean(d) - 1.96 * sd(d)/sqrt(n) > 0` at 10M rounds. The section 3 range is a soft check: outside it = WARN and send the result to Vance, not FAIL.
- `basic-martingale`: graded by invariant I-1. EV per unit wagered must match basic-flat's within the ratio-estimator CI: `SE = sd(r_i - rho * w_i) / (mean(w) * sqrt(n))`, where `rho` = EV per unit wagered, `r_i` = round result, `w_i` = amount wagered.

Always report n, seed, rules id, TC rounding mode (Hi-Lo) and the CI next to every EV (`simulation-statistics` template).

## Sources

- Wizard of Odds, "Blackjack Rule Variations" and house-edge calculator (via trainblackjack.app "Blackjack House Edge"), as recorded in `.claude/skills/known-benchmarks`.
- Wizard of Odds, "Blackjack - General Questions", https://wizardofodds.com/ask-the-wizard/blackjack/general/ (Never Bust 3.91%, Mimic the Dealer 5.48%); confirmed via web search, primary page not fetchable from the sandbox.
- Wizard of Odds variance appendix (SD 1.142), via `.claude/skills/simulation-statistics`.
- casino.org, "Surrender In Blackjack", https://www.casino.org/blog/when-should-you-surrender-in-blackjack/ and Hard Rock Bet, "Blackjack odds", https://www.hardrock.bet/casino/how-to-play-blackjack/odds/ (late surrender about +0.07-0.08%, secondary corroboration only)
- urbino.net, "Blackjack Win Percentage" (mimic about 5.5%), https://urbino.net/?p=793
- wifitalents.com, "Blackjack statistics" (never bust 3.91%), https://wifitalents.com/blackjack-statistics/
- Cornell Math Explorers' Club, "Blackjack" (about 6% for no-double never-bust variants), https://pi.math.cornell.edu/~mec/2006-2007/Probability/Blackjack.htm
- Arnold Snyder, "Beat the 6-Deck Game" excerpt, Las Vegas Advisor, https://www.lasvegasadvisor.com/blog/an-excerpt-from-arnold-snyders-beat-the-6-deck-game/ (Hi-Lo 1-8 play-all +0.50%)
- `.claude/skills/bet-spread-design`, `.claude/skills/betting-systems`, `.claude/skills/simulation-statistics`
