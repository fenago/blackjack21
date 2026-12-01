# Information architecture (first draft)

Owner: Juni. Status: draft v1 for Nova. Two destinations, max 2 levels deep. Routes need Kai's confirmation.

## Sitemap and routes
```
/        Play (default landing; first hand with zero setup)
  ├─ Bet bar (chips, Clear, bet amount) ─ inline
  ├─ Action bar (Hit · Stand · Double · Split · Surrender) ─ inline
  ├─ Coach control (Off · Flag mistakes · Show best move) ─ inline
  ├─ Count panel (Hi-Lo, toggle) ─ inline
  └─ Shoe meter (cards left + cut card) ─ inline
/lab     Strategy Lab
  ├─ Setup (rules preset, strategies 2–4, hands, seed, Run)
  ├─ Running (progress, live EV, Cancel) ─ same page, replaces Run area
  └─ Results (verdict → strategy cards → bankroll chart → comparison table)
Sheets (overlay, any route): Settings · Keyboard shortcuts (?) · About & disclaimer
```
No other routes in the draft. Unknown routes redirect to `/`. Hand history, `/about` page and shareable Lab URLs are out of draft scope.

## Screen inventory
| Screen | Purpose | Primary action (always visible, no scroll) |
|---|---|---|
| Play | Play hands, learn basic strategy | Deal (betting phase) / action bar (player turn) |
| Strategy Lab | Compare 2–4 strategies at scale | Run (setup) / Cancel (running) |
| Settings sheet | Theme, motion, bankroll reset | Close |
| Shortcuts sheet | List keyboard shortcuts | Close |
| About & disclaimer sheet | What this is, educational-only, credits | Close |

## Navigation
- **Desktop/tablet (≥ 768 px):** top bar: logo "Blackjack21" · Play · Strategy Lab · (right) Settings icon button. Current page marked with `aria-current="page"` plus a visible indicator (not color alone).
- **Phone (< 768 px):** compact top bar (logo + Settings), bottom tab bar with Play / Lab (icons + text labels).
- **Footer (every screen):** "Educational simulator. No real money." + link "About & disclaimer" (opens sheet). Never a blocking modal.
- Switching Play ↔ Lab keeps state: an in-progress hand stays as it was; a running simulation keeps running (worker lives at app level) and the Lab tab shows a small progress badge ("Lab 42%").
- Sheets: focus moves into the sheet, Esc closes, focus returns to the opener.

## Settings sheet contents
| Setting | Options | Default |
|---|---|---|
| Theme | Dark · Light · Match system | Dark |
| Reduce motion | Match system · On · Off | Match system |
| Bankroll | "Reset bankroll to 1,000" (confirm) | — |
Persist in localStorage (wrapped in try/catch; if unavailable, settings just don't persist).

## Label glossary (plain first, technical as secondary hint)
| Show | Secondary / tooltip | Avoid |
|---|---|---|
| Strategy Lab | — | Simulator, Sandbox |
| Coach | "Basic strategy hints" | Assistant, AI |
| Card count (Hi-Lo) | Running count, True count | RC, TC alone |
| Cards left in shoe | Cut card | Penetration (only in rules details) |
| Offline shoe | "Cards from the built-in shuffler" | LocalShoe, fallback |
| Dealer stands on soft 17 | S17 | S17 alone |
| Average result per hand (EV) | Expected value | ROI, edge |
| House edge | Casino's long-run advantage | Vig |
| Swing per hand (SD) | Standard deviation | σ alone |
| 95% range | Confidence interval | CI alone |
| Hands to simulate | — | Iterations, N |
| Seed | "Same seed = same cards, so results repeat" | RNG seed |

## Persona reach (≤ 2 taps)
- Curious Strategist → coach: Play loads (0) → Coach "Flag mistakes" (1).
- Aspiring Counter → Basic vs Hi-Lo: Lab tab (1) → preset "Run" (2).
- Educator demo: Lab tab (1) → preset Run (2).
