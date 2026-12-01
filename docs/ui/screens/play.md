# Screen spec: Play (`/`)

Owner: Lumen (visuals). Behaviour, copy and states: Juni (`docs/ux/flows/play.md`, `docs/ux/states.md`, `docs/ux/micro-interactions.md`). Tokens: `docs/ui/tokens.md`. Motion: `docs/ui/motion-specs.md`. Nova builds.

Focal point per phase: **betting**, the bet circle and the Deal button. **Player turn**, the active hand and the action bar. **Settled**, the result banner. Everything else recedes: `--text-secondary`, no accent.

## 1. Layers (back → front)
| z | Layer | Material |
|---|---|---|
| 0 | `.bg-felt` (radial felt gradient + vignette), full viewport | CSS gradient |
| 1 | Optional Aurora ambience (React Bits), dark theme only, `opacity 0.35` | WebGL canvas, `pointer-events: none`, `aria-hidden` |
| 10 | Wells, totals, bet circle, shoe | glass-1 **flat** |
| 20 | Playing cards, chips | solid |
| 30 | Nav, action bar, rail, chip tray, tab bar | glass-2 (blur) / glass-1 flat |
| 40 | Toast, coach hint, result banner | glass-3 (blur), one at a time |
| 50 | Sheets (Settings, Shortcuts, About) + `.scrim` | glass-3 (blur) |

Blurred-element count, worst case: desktop = nav, rail, action bar + 1 transient = 4. Phone = top bar, action bar, tab bar + 1 transient = 4. The chip tray is glass-1 flat. Tooltips are solid (`--surface-solid-2`) so they don't spend the budget.

## 2. Desktop (≥ 1024px): wireframe at 1440 × 900
```
┌ nav · glass-2 · h56 · sticky ───────────────────────────────────────────────────────────────┐
│ ♠ Blackjack21     [ Play ] Strategy Lab                                   ◐  ⚙              │
├─────────────────────────────────────────────────────────────────┬───────────────────────────┤
│ TABLE (flex 1, max 880, centred; padding 32)                    │ RAIL · w320 · glass-2     │
│                                                    ┌shoe┐       │ ┌ Bankroll ────────────┐  │
│        Dealer · Shows 9            (on felt)       │▓▓▓ │       │ │ 1,015 units (display)│  │
│   ┌ dealer well · glass-1 flat ───────────────┐    └────┘       │ └──────────────────────┘  │
│   │  [card][card]                     ( 19 )  │                 │ ┌ Coach ───────────────┐  │
│   └───────────────────────────────────────────┘                 │ │ Off·Flag·Best (seg.) │  │
│                                                                 │ │ 18 of 20 matched     │  │
│        ┌ result banner (glass-3, settled only) ┐                │ └──────────────────────┘  │
│                                                                 │ ┌ Card count (Hi-Lo) ──┐  │
│   ┌ player well(s) · glass-1 flat ─────────────┐                │ │ toggle · RC +3 TC +1 │  │
│   │  [card][card][card]          ( Hard 16 )   │                │ └──────────────────────┘  │
│   └────────────────────────────────────────────┘                │ ┌ Shoe ────────────────┐  │
│                    ( bet circle + chip stack )  Bet 25          │ │ 214 cards left       │  │
│                                                                 │ │ ▓▓▓▓▓▓▓▓░░|░ cut     │  │
│  ┌ chip tray · glass-1 flat ─────┐   ┌ action bar · glass-2 ──┐ │ └──────────────────────┘  │
│  │ (5)(25)(100)(500)   Clear     │   │ Hit Stand Double Split │ │                           │
│  └───────────────────────────────┘   │ Surrender     [ Deal ] │ │                           │
│                                      └────────────────────────┘ │                           │
├─────────────────────────────────────────────────────────────────┴───────────────────────────┤
│ footer: Educational simulator. No real money. · About & disclaimer        (footnote, h40)   │
└─────────────────────────────────────────────────────────────────────────────────────────────┘
```
- Page grid: `grid-template-columns: minmax(0,1fr) var(--rail-w)`, gap 24, page padding 24, max width `--content-max` 1200 + rail. Below 1024 the rail moves under the table (section 4).
- The table column is a vertical stack. Gaps: dealer label→well 8, dealer well→banner zone 24, banner zone min-height 96 (it reserves space so nothing jumps), banner zone→player wells 24, wells→bet circle 24, bet circle→controls 32.
- Bottom controls row: chip tray (left, auto width) and action bar (right, auto width, min 520) share one row. In the betting phase the action bar shows **Deal** (primary) with the actions hidden. In the player turn the chip tray is disabled (opacity 0.5, `aria-disabled`) and the actions show. The row height stays 72, so the layout never jumps.

## 3. Phone (< 768px): wireframe at 390 × 844
```
┌ top bar · glass-2 · h48 ───────────────┐
│ ♠ Blackjack21         1,015 u    ⚙     │   bankroll moves into the top bar (headline, tabular)
├────────────────────────────────────────┤
│ Shoe 214 ▓▓▓▓▓░|  · [Coach & count ▾]  │   table HUD row, h36, on felt, glass-1 flat pills
│  Dealer · Shows 9                      │
│  ┌ well ────────────────────┐ (19)     │
│  │ [c][c]                   │          │   cards 72 wide (56 with 3–4 split hands)
│  └──────────────────────────┘          │
│     ┌ banner zone min-h 72 ┐           │
│  ┌ player hands: swipe row ─────────┐  │   split: scroll-snap row, active hand centred
│  │ [c][c][c]   (Hard 16)  Hand 1/2 │  │
│  └──────────────────────────────────┘  │
│          ( bet circle ) Bet 25         │
│  Educational simulator. No real money. │   footer line, footnote, h28
├────────────────────────────────────────┤
│ chip tray · glass-1 flat · h64 · x-scroll (5)(25)(100)(500) Clear │
├────────────────────────────────────────┤
│ action bar · glass-2 · h72             │   fixed, above the tab bar, thumb zone
│ [Hit] [Stand] [Double] [Split] [⋯]     │   Surrender sits behind ⋯ when 5 won't fit (< 360)
├────────────────────────────────────────┤
│ tab bar · glass-2 · h64 + safe area    │
│   ♠ Play            ⚗ Lab              │
└────────────────────────────────────────┘
```
- Padding: 16 horizontal. Action buttons: equal flex, height 48, gap 8, radius 12. Deal is full width, height 52.
- "Coach & count ▾" expands an **inline** glass-2 panel (not an overlay) under the HUD row. It holds the coach segmented control, the count toggle and its readout. Collapsed by default, and the state persists.
- The chip tray and action bar swap the same way as on desktop: betting shows chips + Deal, player turn shows actions (the chip tray hides there to save height).
- Tablet (768–1023): desktop layout with no rail column. The rail cards sit in a 2-column grid under the table; the action bar and chip tray stay together in the bottom row.

## 4. Components

### Card wells (dealer, player)
`.glass-1.glass-flat.card-well`, radius 12, padding 12, min-width = 1 card + 3 fan offsets, `display:flex`. Cards sit absolutely positioned at `left: i * var(--card-w) * var(--card-fan)`. Label above the well, on felt: `text-callout text-on-felt-muted` ("Dealer · Shows 9", "You").
- **Total pill** (to the right of the well, vertically centred): glass-1 flat, radius pill, height 32, padding-x 12, `text-headline tabular`. Content examples: "Hard 16", "Soft 17", "Blackjack" (accent text, plus a `Sparkles` 16px icon), "Bust 23" (text-secondary plus a `CircleSlash` icon, **no red**). The dealer total is hidden until the hole card flips; before that the pill shows "Shows 9".

### Playing cards
`.playing-card` with `<img src={card.images.svg ?? card.image} width={W} height={W*314/226} alt="10 of hearts" decoding="async">`. Always use the URL from the response; never build it from the code (Ace of Diamonds exception). The SVG is preferred.
- Face-down card: the API back `https://deckofcardsapi.com/static/img/back.png` inside the same `.playing-card` (alt "Face-down card"). See open question 1.
- Image failure fallback (`card-image-failed`): white `--card-face` box with rank at top-left (`text-headline`, 600) and the suit glyph below it, then a large centre glyph (`text-title-1`). Colour `--suit-red` / `--suit-black`. Visually hidden: "10 of hearts".
- Cards are **never** glass, tinted, blurred, or reduced in opacity, except finished split hands at opacity 0.7 (cards only).

### Split hands (2–4)
- Desktop: hands side by side in one row, gap 24, centred, each with its own well, total pill and result pill. With 3–4 hands at 1024–1279px, use `--card-w: 92px`.
- **Active hand:** `.hand-active` (2px accent outline, offset 4) + translateY(−8px) (`distance.activeHandLift`) + label pill above it, "Playing hand 2 of 3" (glass-1 flat, `text-callout`, accent text). Meaning is outline + lift + text, never colour alone.
- Finished hands: cards at opacity 0.7, total and result pills at full contrast. Waiting hands: normal.
- Phone: horizontal `scroll-snap-type: x mandatory` row; each hand is 85% of the viewport width, and the active hand auto-scrolls to the centre (`spring.gentle`). Page dots under the row (6px, accent for the active one, plus the "Hand 1 of 2" text).

### Bet circle + chip stack
`.bet-circle` (88/104px, 2px dashed on-felt @ 55%). The chip stack inside shows up to 5 chips (each offset −2px Y) plus the amount label beneath: "Bet 25" (`text-headline tabular text-on-felt`). With more than 5 chips, show the top 5 plus a "+3" badge. Empty: the label reads "Place a bet" in on-felt-muted.

### Chip tray
glass-1 flat, radius pill, padding 8, gap 12. Contents: `.chip-token[data-value]` buttons (48/52/56px; the hit area is never under 44), then a **Clear** ghost button. Each chip has the accessible name "Add 25" and its value printed on it. Over-limit hint text appears under the tray: `text-callout text-warning`.

### Action bar
glass-2 (blur), radius 20, padding 12, gap 8. The order is fixed: Hit · Stand · Double · Split · Surrender. Buttons are `variant="glass"` (glass-1 tint inside the bar, without its own blur), height 48, min-width 88, `text-headline`. A lucide icon (20px, stroke 1.75) sits left of the label (`Plus` Hit, `Hand` Stand, `ChevronsUp` Double, `Split` Split, `Flag` Surrender). The shortcut hint at the right edge is a `kbd` (footnote, border-subtle, radius 6, min-width 20): H S D P R.
- **Primary** (Deal; also the coach "best move" when that mode is on): `bg-accent text-accent-contrast`, hover `--accent-hover`, pressed `--accent-pressed`. Only one accent-filled button is on screen at a time.
- Coach "Show best move": the recommended button gets a badge, a 20px-tall pill at its top-right, "Coach" + `Lightbulb` 12px, bg `--info-soft`, text `--info`. The button fill doesn't change.
- Disabled: opacity 0.45 on the label and icon, and the border stays (`--glass-border`). The reason is in the tooltip and in `aria-describedby`.

### Shoe (on table) and shoe meter
- **Shoe object:** top-right of the table column, 0.8 × card width, 3 stacked card backs offset 2px and rotated −8°. It is the origin point of every deal. "Dealing…" shimmer: MV-01b.
- **Shoe meter** (rail card / phone HUD): a 6px bar, radius pill, track `--border-subtle`, fill `--text-secondary`. Cut card marker: a 2px × 12px `--accent` tick at the cut position with a footnote label "Cut card". Text: "214 cards left" (`text-callout tabular`).
- **Offline shoe badge:** glass-1 flat pill, `WifiOff` 14px + "Offline shoe" in `--warning`, beside the meter. It persists until resolved.

### Coach, count, bankroll (rail cards)
Rail = glass-2 container, padding 16, gap 16. Inside it, the cards are **sections separated by 1px `--border-subtle` dividers**, not nested glass (≤ 2 stacked). Section title `text-callout text-fg-muted` in sentence case.
- Bankroll: "1,015" `text-display tabular` + "units" `text-callout`. Count-up per MV-11. The last change ("+15") sits under it in success / text-secondary.
- Coach: toggle-group (segmented), 3 items, height 36, radius pill. The selected item is `bg-accent-soft` + 600 weight + check icon. Below it: "Matched basic strategy on 18 of 20 decisions" (`text-callout`).
- Card count: switch + label. When on: "Running count **+3** · True count **+1** · Decks left 4.1" (`text-callout tabular`, numbers 600 weight).

### Result banner
glass-3 (blur), radius 28, padding 16 × 24, min-width 280, max-width 420. Centred in the reserved banner zone between the dealer and player wells, z 40. It never covers cards or the action bar.

| Result | Icon (24px) | Title (`text-title-2`) | Amount (`text-headline tabular`) | Treatment |
|---|---|---|---|---|
| Blackjack | `Sparkles` accent | "Blackjack!" in ShinyText (accent → #FFF3C4 shine) | "+15" success | `.glow-accent` |
| Win | `CircleCheck` success | "You win" | "+10" success | none |
| Push | `Equal` fg-muted | "Push" | "Bet returned" | none |
| Lose / Dealer wins | `CircleMinus` fg-muted | "Dealer wins" | "−10" fg-muted | none |
| Bust | `CircleSlash` fg-muted | "Bust" | "−10" fg-muted | none |
| Surrender | `Flag` fg-muted | "Surrendered" | "Half bet returned" | none |

Split rounds: each hand gets a **result pill** under its well (glass-1 flat, icon 16 + "Win +10"). The banner shows the net: "Net +10" with an icon chosen by the sign.

### Coach hint (MI-07)
glass-3 (blur), radius 20, max-width 360, padding 12 × 16, anchored 12px above the action bar. Its arrow (8px, same material) points at the related button. Layout: `Lightbulb` 20px in an `--info-soft` circle, then **"Coach: Hit was the best move."** (`text-body` 600), then a reason line (`text-callout text-fg-muted`), then a × button (32px). It must not overlap the focused button: if it would, flip it to the side of the bar.

### Toasts (MI-10)
glass-3 (blur), radius 20, top-centre, 16px under the nav, max-width 420, z 40. Icon + one or two lines + an optional action (ghost button). Only one at a time. During a result banner the toast waits (budget: one blurred transient).

## 5. States quick map
| State | Visual change |
|---|---|
| app-loading | Wells and rail as glass-1 flat skeleton bars (`--border-subtle`), no shimmer under reduced motion |
| loading-deal | Face-down cards in flight (MV-01) |
| api-slow | Shoe shimmer + "Dealing…" `text-footnote` under the shoe |
| bankroll-empty | Banner zone shows a glass-2 panel: copy + primary "Reset bankroll to 1,000"; Deal disabled |
| dealer-turn | Footnote "Press Space to skip" under the dealer well |
| shuffling | Shoe meter refills (MV-08 bar animation); toast |

## 6. Themes
- **Dark:** felt `#0F3D30 → #06140F` + vignette, navy glass, white text, gold accent. Aurora is allowed.
- **Light:** pale sage felt `#E1EEE7 → #BFD9CC`, white glass, ink text, deep gold `#7A590C` accent (on glass or solid only), cards with a `--card-border` edge. **No Aurora** in light (it washes out); static felt only.

## 7. Polish checklist (Vera / Juni review)
- [ ] One accent-filled button at a time; gold only on primary, active hand and blackjack
- [ ] ≤ 4 blurred surfaces, ≤ 2 stacked (DevTools Layers)
- [ ] Banner zone reserved, so there is no layout shift on settle (CLS 0)
- [ ] Totals readable on both themes; contrast per tokens.md section 7
- [ ] Split with 4 hands fits at 1024px and on 390px phones (swipe)
- [ ] Coach hint never covers the focused button (WCAG 2.4.11)
- [ ] No Apple logos, SF Symbols or Apple product names

## Open questions
1. **Card back:** API `back.png` (default in this draft) or our own branded back (CSS: navy `#121A2A`, 1px gold inset border, a small ♠ monogram)? Dr. Lee's call, via Ace.
2. **Aurora on by default** in dark mode? I propose on for capable devices (lazy-loaded, paused in Lab and when hidden) and off under reduced motion, Save-Data or ≤ 4 cores. Settings toggle "Table ambience". Juni: add it to the Settings sheet?
3. Juni: a "Reduce transparency" setting (Match system · On · Off) to pair with Reduce motion? CSS hook `data-transparency` is ready.
