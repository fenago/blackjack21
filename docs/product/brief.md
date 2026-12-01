# Blackjack21 POC brief
_Status: first-draft scope approved by Dr. Lee (via Ace) on 2026-12-01 · Owner: Morgan_

**Problem:** People hear that card counting, "never bust" or Martingale "work", but have no safe, quick way to check. Playing a few hands proves nothing, and real casinos cost real money.
**Primary user:** [The Curious Strategist](personas.md#the-curious-strategist) (secondary: [The Aspiring Counter](personas.md#the-aspiring-counter)).
**Goal:** In one session, Dr. Lee can play correct blackjack hands and compare 2–4 techniques over at least 100k seeded hands, ending with a plain-language verdict backed by EV ± 95% CI.

## In scope (first draft, priority order)
1. **Play screen:** chip betting → deal → hit / stand / double / split / surrender (only when the rules allow) → dealer plays → settle → bankroll updates. Cards come from the Deck of Cards API (ApiShoe) with automatic fallback to the seeded LocalShoe. Shows cards remaining and a reshuffle notice.
   - Optional **strategy coach** toggle (basic-strategy move, flags mistakes).
   - Optional **Hi-Lo count** display (running and true count).
2. **Strategy Lab:** rules preset (default 6D S17 DAS 3:2, H17 variant, 6:5 variant); 2–4 strategies (Basic Strategy flat bet, Hi-Lo 1–8 spread, Mimic the Dealer, Never Bust, Basic + Martingale); 10k / 100k / 1M hands; seed. Runs in a Web Worker with live progress. Results: plain-language verdict first, then EV/hand ± 95% CI, house edge %, SD, bankroll chart, comparison table.
3. **Glass UI** (Apple-inspired): dark default + light theme, responsive, WCAG 2.2 AA, reduced motion and reduced transparency, "Educational simulator, no real money" disclaimer always reachable.

Rule semantics, strategy definitions and benchmark numbers come from Vance (docs/strategy/). Stories reference them; they do not restate them.

## Out of scope (first draft)
- Accounts, logins, saving results (Netlify Blobs), sharing links
- Sounds, Illustrious 18 / deviation UI, side bets, multiplayer
- Insurance UI: insurance is declined by default (exact rule in Vance's rules spec)
- Risk-of-ruin metric, custom rule editing beyond the three presets, custom bet ramps
- Real money of any kind

## Success metrics
| Area | Metric | Target | Measured by |
|---|---|---|---|
| Correctness | Basic Strategy house edge, default preset, 1M seeded hands | Within Vance's tolerance of his benchmark (docs/strategy/benchmarks.md) | Vera, statistical-verification |
| Correctness | Strategy chart in code matches Vance's JSON | 100% of cells | Vera, strategy-validation |
| Correctness | Engine edge-case suite (peek, split aces, 6:5, H17, reshuffle) | 100% pass | Vera, unit-testing |
| Repeatability | Same preset + strategies + hands + seed | Identical results | Vera |
| Performance | 100k-hand run, one strategy, typical laptop | ≤ 10 s; `elapsedMs` reported | Vera, performance-testing |
| Performance | UI during a run | Progress updates ≥ 1/s; buttons respond while running | Vera |
| Usability | Play one hand after betting | ≤ 3 taps for a stand-or-hit hand | Juni + Vera walkthrough |
| Usability | Compare two strategies from Lab landing | < 1 minute, first-time user | Juni walkthrough |
| Accessibility | axe scan, Play and Lab, both themes | 0 serious/critical | Vera, accessibility-testing |
| Resilience | Deck of Cards API unavailable | Play continues on LocalShoe with a visible notice | Vera, api-failure-testing |

## Assumptions
- Single player vs dealer; play chips only; amounts are fictional units.
- Lab always uses LocalShoe (seeded, offline, fast); Play uses ApiShoe unless `?shoe=local&seed=<n>` or fallback.
- Bet unit = table minimum. Lab EV and SD are reported per hand in initial-bet units.
- Dr. Lee deploys `main` to Netlify manually; Deploy Previews are optional for the draft.

## Risks and mitigations
| Risk | Mitigation |
|---|---|
| Deck of Cards API slow, down or deck expires | Automatic LocalShoe fallback with notice (PLAY-04) |
| 1M-hand runs too slow on weaker devices | Worker + progress + cancel; 100k is the default preset |
| Wrong blackjack numbers undermine trust | Vance owns benchmarks; Vera's statistical check gates the release |
| Users read results as gambling advice | Disclaimer + verdict wording reviewed by Vance (no "you will win") |
| Scope creep (deviations, saving, sharing) | Parked in backlog "Later" |

## Open questions → [docs/decisions-needed.md](../decisions-needed.md)
