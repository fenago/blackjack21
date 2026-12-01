# State inventory (first draft)

Owner: Juni. Copy rule: what happened → what we did → what you can do, ≤ 2 short sentences. No raw error codes in the main message. No alarming red for recoverable states.

## App
| State | Trigger | User sees | Primary action | Copy |
|---|---|---|---|---|
| app-loading | First load | Table/Lab layout with glass skeletons; no spinner > 1 s on its own | — | — |
| storage-unavailable | localStorage throws | Nothing (settings just don't persist) | — | — |

## Play
| State | Trigger | User sees | Primary action | Copy |
|---|---|---|---|---|
| betting | Settled or first load | Chips, bet amount, Deal enabled | Deal | — |
| bet-invalid | Bet < table min | Deal disabled + reason | Add chips | "Minimum bet is 5." |
| loading-deal | Deal pressed, API pending ≤ 1 s | Face-down cards travelling (MI-01) | — | — |
| api-slow | No cards after 1 s | Shimmer on shoe | — | "Dealing…" (shoe label) |
| api-failed → offline shoe | No cards after 3 s, network error, non-JSON/500, `success:false` without cards | Hand continues with offline shoe; persistent "Offline shoe" badge in shoe meter; one toast | "Try card service again" (between hands only) | "The card service isn't responding. We switched to the built-in shuffler, so your game continues." |
| card-image-failed | Card image fails to load | Styled text card "10 ♥" (rank + suit symbol + suit word for SR) | — | — |
| deck-expired | API 404 / "Deck ID does not exist" | New shoe created between hands; count resets | — | Toast: "New shoe shuffled." |
| short-draw | API `success:false` with partial cards | Treated as cut card: finish hand (offline shoe if needed), reshuffle after settle | — | Toast: "The shoe ran low. New shoe shuffled." |
| reshuffle | Cut card reached | Between hands only: shoe meter refills, count resets | Deal | "Cut card reached. New shoe shuffled." |
| player-turn | Deal complete, no blackjack | Action bar enabled per engine | Hit / Stand… | — |
| action-disabled | Action not legal | Disabled button, reason on hover/focus | — | e.g. "Split needs two cards of the same value." / "Not enough bankroll to double." / "Surrender isn't allowed at this table." |
| dealer-turn | All player hands done | Hole flip, dealer draws; "Skip" hint | Space/Enter skip | — |
| settled | Dealer done | Result banner(s), bankroll count-up | Deal | See MI-05/06 |
| bankroll-empty | Bankroll < table min after settle | Deal disabled; friendly panel | Reset bankroll to 1,000 | "You're out of chips. That happens to everyone here. Reset to 1,000 and keep practising?" |
| coach-unavailable | No chart for active rules | Coach control disabled with reason | — | "Coach isn't available for these rules yet." |

**Offline shoe details:** while offline, retry is never automatic mid-hand. "Try card service again" re-tests between hands; on success the badge goes away with toast "Card service is back. New shoe shuffled." (switching shoes always means a new shoe and count reset).

## Lab
| State | Trigger | User sees | Primary action | Copy |
|---|---|---|---|---|
| empty | First visit, no saved config | Preset card above setup | "Run this comparison" | "**Basic Strategy vs Hi-Lo count**, 6 decks, 100,000 hands. See whether counting really beats the house." |
| setup-ready | ≥ 2 strategies | Run enabled | Run | "All strategies play the same shuffled cards." |
| setup-invalid | < 2 strategies | Run disabled + reason | Pick strategies | "Pick at least 2 strategies to compare." |
| running | Run | Progress, live averages, setup disabled | Cancel | "Simulating… 312,000 of 1,000,000 hands (31%)" |
| cancelled (partial) | Cancel after ≥ 1% | Results view with "Partial" tag on verdict and every number | Run again | "Cancelled after 312,000 of 1,000,000 hands. These partial results are less certain." |
| cancelled (too early) | Cancel < 1% | Back to setup | Run | "Cancelled before enough hands to show results." |
| complete | Worker `done` | Results (MI-09) | Change settings / Run again | Verdict templates in flows/lab.md |
| failed | Worker error / crash | Setup kept, inline error panel (not red) | Retry; secondary "Try 100,000 hands" | "The simulation stopped unexpectedly. Your settings are saved. Try again, or try fewer hands." Details (collapsed): error message for bug reports. |
| unsupported | No Web Worker support | Lab setup disabled; Play unaffected | Go to Play | "This browser can't run simulations. Try a current version of Chrome, Edge, Firefox or Safari." |
| background-run | User leaves /lab while running | Nav badge "Lab 42%"; on completion nav badge "Results ready" | — | — |
