---
name: card-table-visual-design
description: Designs the Blackjack21 Play table visuals and layout (felt background, shoe, dealer and player areas, glass card wells, solid Deck of Cards API card images, bet circle and chips, action bar, totals, coach area, result banner) for phone and desktop, in dark and light themes. Use when designing or reviewing the Play screen, table layout, card or chip visuals, split-hand layout, or responsive behavior of the table.
---

# Card table visual design (Lumen)

Output: `docs/ui/screens/play.md` (+ mockup images if produced).

## Layout zones (top → bottom)
```
┌──────────────── top bar (glass-2): logo · Play · Lab · Settings ───────────────┐
│ Shoe (top-right, with remaining-cards meter)        Discard (top-left)         │
│                 DEALER HAND (glass-1 well)  total chip                         │
│                                                                                │
│                 PLAYER HAND(S) (glass-1 wells) total chips                     │
│                 Bet circle + chip stack                                        │
├──────── action bar (glass-2): Hit · Stand · Double · Split · Surrender ────────┤
│ Chip tray (glass-1)                       Bankroll · Coach toggle               │
└────────────────────────────────────────────────────────────────────────────────┘
```
Phone (390 px): action bar fixed at bottom in thumb zone, buttons ≥ 44 px tall; chip tray becomes a horizontal scroller above it; split hands become a horizontally swipeable row with the active hand outlined in accent.

## Cards
- Use the API's `image` / `images.svg` (SVG preferred for crispness); the Ace of Diamonds uses its own filename — always use the URL from the response.
- Cards are solid with a subtle shadow, never glass, never tinted. Card back: the API back image or our own branded back (a decision for Dr. Lee).
- Size: phone ~64 px wide, desktop ~110 px; overlap 30% within a hand.
- Totals: pill beside each hand showing "Soft 17" / "Hard 16" / "Blackjack" / "Bust 23".

## Atmosphere
- Background: `--felt-from` → `--felt-to` radial gradient; optionally a very slow React Bits background at low opacity (reactbits-sourcing), static under reduced motion.
- Gold `--accent` used only for: primary action, active hand outline, blackjack moment.

## Checklist
```
- [ ] Phone and desktop layouts
- [ ] Single hand, split (2–4 hands), dealer-blackjack states
- [ ] Dark + light themes
- [ ] Coach hint placement doesn't cover cards or the focused button
- [ ] Contrast of totals and buttons verified
```
Handoff: Nova (build), Juni (usability review).
