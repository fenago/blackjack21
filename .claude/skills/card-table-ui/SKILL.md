---
name: card-table-ui
description: Builds the Blackjack21 Play screen - glass table layout, dealer and player areas, solid playing cards from the Deck of Cards API image URLs on glass card wells, shoe and discard indicators, bet controls with chips, the action bar (Hit, Stand, Double, Split, Surrender) with legality from the engine, the optional strategy coach hint, and keyboard shortcuts. Use when building or changing anything on the Play table.
---

# Card Table UI (Nova)

## Layout (phone-first; desktop scales up)
```
[ shoe: remaining / penetration bar ]          [ settings ]
              DEALER hand + total
        ---------------------------------
   PLAYER hand(s) + totals   (split hands side by side)
   [ coach hint (optional, dismissible) ]
   [ bet: chips rack | current bet | bankroll ]
   [ Hit ] [ Stand ] [ Double ] [ Split ] [ Surrender ]   <- sticky bottom on phone
```

## Rules
- Card images: use `card.image` / `card.images.svg` from the Card object (never build URLs; the Ace of Diamonds file name differs). Back: `https://deckofcardsapi.com/static/img/back.png`. Always set `alt` (e.g. "King of Spades") and explicit width/height to avoid layout shift.
- Action buttons are enabled from the engine's `HandView` flags (`canDouble`, `canSplit`, `canSurrender`) - never re-derive legality in the UI.
- Totals show soft hands as "Soft 17" (or "7 / 17"), per Juni's spec.
- Coach: when enabled and the player's action differs from the basic-strategy action, show the recommended move after the action (or before, per coach mode) with a one-line reason.
- Keyboard: H hit, S stand, D double, P split, R surrender, Space/Enter deal. Show shortcuts in tooltips.
- Live region announces each dealt card and the round result.
- Show the "Educational simulator - no real money" disclaimer in the footer.

## Build checklist
```
- [ ] Table, hands, totals render from engine state only
- [ ] Deal/hit/flip animations per micro-interaction-implementation
- [ ] Action bar legality from HandView
- [ ] Bet controls: chips, clear, repeat bet, bankroll display (units)
- [ ] Shoe indicator from shoe.remaining() + reshuffle notice
- [ ] Coach hint
- [ ] Keyboard shortcuts + live announcements
- [ ] 360 px wide phone and 1440 px desktop both look right
```

Handoff: -> Vera (e2e-testing, accessibility-testing); visual review by Lumen and Juni.
