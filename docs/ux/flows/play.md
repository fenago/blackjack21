# Flow: Play (bet → deal → act → dealer → settle)

**Persona/job:** Curious Strategist, "play a hand fast and learn the right move".
**Entry:** `/` loaded. **Exit:** hand settled, bankroll updated, Deal ready.
**Rules source:** Vance's rules spec (`docs/strategy/rules-spec.md`, not written yet). Until then use the `RulesConfig` default in CLAUDE.md. Legal actions always come from the engine; the UI never invents rules.
**Test hook:** `?shoe=local&seed=<n>` deals from a seeded LocalShoe.

## Phases (UI view of Dex's round state machine)
`betting → dealing → (peek) → player-turn → dealer-turn → settled → betting`
Plus between-hand `shuffling` when the cut card was reached.

## Main flow
```mermaid
flowchart TD
  A[Betting: bet preset = last bet, default 10] --> B{Bet valid? min ≤ bet ≤ min of bankroll, max}
  B -- no --> B1[Deal disabled + reason text] --> A
  B -- yes --> C[Deal: Space / Enter / click]
  C --> D[Optimistic face-down cards, P D P D]
  D --> E{Cards arrived?}
  E -- "≤ 1 s" --> F[Faces revealed, totals shown]
  E -- "> 1 s" --> E1[Shoe shimmer 'Dealing…'] --> E2{"> 3 s or error?"}
  E2 -- no --> F
  E2 -- yes --> X[Switch to offline shoe, notice, deal continues] --> F
  F --> G{Dealer peek: upcard A or 10-value}
  G -- dealer blackjack --> S[Flip hole card → settle]
  G -- no / not applicable --> H{Player blackjack?}
  H -- yes --> S
  H -- no --> I[Player turn: action bar focused]
  I --> J{Action}
  J -- Hit --> K[Deal 1 card] --> L{Total > 21?}
  L -- yes --> M{More split hands?}
  L -- "= 21" --> M
  L -- no --> I
  J -- Stand --> M
  J -- Double --> N[Bet ×2, 1 card, auto-stand] --> M
  J -- Split --> O[Two hands, each gets 2nd card, play hand 1] --> I
  J -- Surrender --> P[Lose half bet, hand ends] --> S
  M -- yes --> Q[Next hand becomes active] --> I
  M -- no --> R{All player hands bust or surrendered?}
  R -- yes --> S
  R -- no --> T[Dealer turn: flip hole card, draw per rules] --> S
  S[Settle: result banner + bankroll count-up] --> U{Cut card reached?}
  U -- yes --> V[Shuffling notice between hands] --> A
  U -- no --> A
```

## Step details
| Step | What the user sees | Focus | Micro-interaction / state |
|---|---|---|---|
| Betting | Chips 5 · 25 · 100 · 500, bet amount, Clear, Deal (primary). Bet persists from last hand. | Deal | MI-03, `betting` |
| Dealing | 4 cards travel in, P D P D; hole card face down; totals appear as each card lands | stays | MI-01, `loading-deal` |
| Player turn | Totals with label "Soft 17" / "Hard 16"; dealer "Shows 9"; only legal actions enabled; disabled ones say why on focus/hover | Hit (first enabled action) | MI-04, MI-07 |
| Split | Hands side by side; active hand raised + label "Hand 1 of 2"; finished hands dimmed but readable with result | action bar | MI-01, MI-04 |
| Dealer turn | Hole card flips, then dealer draws with pacing; Space/Enter skips to the result | — (no actions) | MI-02 |
| Settled | Banner per hand ("Win +10", "Blackjack +15", "Bust", "Push", "Lose"), bankroll counts up/down | Deal | MI-05, MI-06, MI-11 |
| Shuffling | Between hands only: "Cut card reached. New shoe shuffled." Count resets to 0. | Deal | `reshuffle` state |

**Tap count:** a standard hand is Deal + 1–2 actions (≤ 3 taps).

## Side controls (inline, never block play)
- **Coach** segmented control: Off (default) · Flag mistakes · Show best move.
  - Flag mistakes: after a non-optimal action, the action **still happens**; a hint appears (MI-07). Session line: "Matched basic strategy on 18 of 20 decisions."
  - Show best move: before acting, the recommended button gets a "Coach" badge (text + icon, not color alone); mistakes are still flagged.
  - Coach answers come from Vance's chart for the active rules (`data/strategy/`).
- **Card count** toggle (off by default): "Running count +3 · True count +1 · Decks left 4.1". Updates as cards are revealed (hole card counts only when flipped). Resets on reshuffle with a notice.
- **Shoe meter** (always on): "214 cards left" + bar with cut-card marker.

## Edge cases
- **Bankroll below table minimum:** Deal disabled; panel "You're out of chips. Reset bankroll to 1,000?" with one button. No shaming copy.
- **Double/Split unaffordable:** button disabled, reason "Not enough bankroll to double".
- **Surrender not allowed by rules:** button disabled, reason "Surrender isn't allowed at this table". (Default rules: no surrender. See open question.)
- **Split aces:** one card each, auto-stand (per Vance's spec); announce it.
- **Mid-hand API failure:** never lose the hand. Finish the hand on the offline shoe; notice explains (see states.md).
- **Cut card reached mid-hand:** never shuffle mid-hand; shuffle after settle.
- **Route change mid-hand:** hand state kept when returning.
- **Rapid key presses:** actions are queued no deeper than 1; input during the deal animation is ignored until actions unlock.

## Open questions
1. Insurance is not in draft scope. Proposal: dealer peeks silently, no insurance offer in v1. Vance/Morgan to confirm.
2. Surrender is in scope but the default rules have none. Should Play use late surrender on? Vance to decide.
3. Table limits and chips (min 5, max 500, bankroll 1,000) are my proposal. Vance/Morgan to confirm.

**States:** see `docs/ux/states.md`. **Criteria:** `docs/ux/acceptance-criteria.md#play`.
