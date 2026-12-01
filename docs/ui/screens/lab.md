# Screen spec: Strategy Lab (`/lab`)

Owner: Lumen (visuals). Behaviour, copy, order and states: Juni (`docs/ux/flows/lab.md`, `docs/ux/states.md#lab`). Numbers and verdict wording: Vance. Charts: Recharts 3 (installed). Shell (nav, footer, sheets): `shell.md`.

Focal point: **setup**, the Run button. **Running**, the progress bar. **Results**, the verdict sentence and its number.

## 1. Materials
- Page background: `.bg-lab` (static navy radial glows on `--bg`). **No Aurora on the Lab** (budget, and nothing should compete with the numbers).
- Panels are **glass-2 flat** (the static gradient needs no blur). Charts and tables sit on **`.surface-solid`** (maximum legibility, per the data-viz rules).
- Blurred elements: nav, the phone tab bar, the phone sticky Run bar and sheets/toasts only.

## 2. Desktop (≥ 1024px): wireframe at 1440 × 900
```
┌ nav · glass-2 ────────────────────────────────────────────────────────────────────┐
├──────────────────────────────┬────────────────────────────────────────────────────┤
│ CONFIG · w380 · sticky        │ RESULTS COLUMN (flex 1)                            │
│ top: 56+24 · glass-2 flat     │                                                    │
│ ┌──────────────────────────┐  │ Strategy Lab (title-1)                             │
│ │ Table rules   [select ▾] │  │ Compare strategies on the same shuffled cards.     │
│ │ 6 decks · S17 · 3:2 …    │  │                                                    │
│ │ Strategies (2–4)         │  │ ┌ VERDICT · glass-2 flat · padding 32 ───────────┐│
│ │ ☑ Basic Strategy         │  │ │ Hi-Lo count did best                (title-2) ││
│ │ ☑ Hi-Lo count (1–8)      │  │ │ +0.62% per hand            (display, success)  ││
│ │ ☐ Mimic the Dealer       │  │ │ Basic Strategy lost −0.48%. (100,000 hands)    ││
│ │ ☐ Never Bust             │  │ │ ⓘ The ranges don't overlap, so … (callout)    ││
│ │ ☐ Basic + Martingale     │  │ └────────────────────────────────────────────────┘│
│ │ Hands  [10k|100k|1M]     │  │ ┌ card ┐┌ card ┐   strategy cards, 2-col grid     │
│ │ Seed   [ 21 ] (New seed) │  │ │ Best ││      │   (1 col < 1280 with 3+ cards)   │
│ │ ─────────────────────    │  │ └──────┘└──────┘                                   │
│ │ [  Run comparison  ]     │  │ ┌ Bankroll over hands · surface-solid · h360 ────┐│
│ │ All strategies play the  │  │ │  chart                         View as table ↗ ││
│ │ same shuffled cards.     │  │ └────────────────────────────────────────────────┘│
│ └──────────────────────────┘  │ ┌ Comparison table · surface-solid ──────────────┐│
│                               │ └────────────────────────────────────────────────┘│
│                               │ Rules · hands · seed · run time (footnote)        │
├──────────────────────────────┴────────────────────────────────────────────────────┤
│ footer                                                                            │
└───────────────────────────────────────────────────────────────────────────────────┘
```
- Grid: `grid-template-columns: var(--lab-config-w) minmax(0,1fr)`, gap 32, page padding 32, max width 1200 + 32·2. Vertical gap between results blocks: 24.
- When running, the Run area inside the config panel becomes the **progress block** (section 4.3). The results column shows the live view, or keeps the previous results dimmed to 0.5 opacity with a "Previous run" tag.

## 3. Phone (< 768px): wireframe at 390 × 844
```
┌ top bar ───────────────────────┐
│ Strategy Lab (title-2)          │
│ ┌ empty-state preset card ─────┐│  glass-2 flat, accent-soft left edge 3px
│ │ Basic vs Hi-Lo · 100k hands  ││
│ │ [Run this comparison]        ││
│ └──────────────────────────────┘│
│ ┌ config (glass-2 flat) ───────┐│  same controls, stacked, padding 16
│ └──────────────────────────────┘│
│ results blocks, stacked, gap 16 │  stat cards 1-col; chart h260; table scrolls x
│ footer line                     │
├ sticky Run bar · glass-2 · h72 ─┤  blurred (content scrolls under); Run full width h52
├ tab bar · glass-2 ──────────────┤  "Lab 42%" badge while running
└─────────────────────────────────┘
```
Tablet (768–1023): single column. The config panel goes first at full width with its controls in 2 columns (rules + hands | strategies + seed). Results follow.

## 4. Components

### 4.1 Config panel
glass-2 flat, radius 20, padding 24 (16 on phone). Field gap 20. Label `text-callout text-fg-muted`; helper `text-footnote text-fg-subtle`. Note that the tertiary token is for solid surfaces only, so on glass use `text-fg-muted`.
- **Select** (rules): height 44, radius 12, bg `--glass-1-bg`, border `--border-strong`, chevron `ChevronDown` 16. The popover is solid `--surface-solid-2`, radius 12, `--elev-glass`, item height 40, selected item has a `Check` icon. The one-line rule summary sits below it in footnote.
- **Strategy checkbox cards:** each is a full-width row, height 56, radius 12, glass-1 flat, padding 12 × 16. Left: a 20px checkbox (radius 6, border-strong; checked = accent fill + `Check` in accent-contrast). Then the name (`text-body` 600) and a description (`text-footnote text-fg-muted`). Right: a 12px series swatch (circle) plus its dash sample, so the colour mapping is learned here. Selected: border `--accent` at 1px + bg `--accent-soft`. The disabled 5th pick has opacity 0.45 and the reason as helper text.
- **Hands** toggle-group: 3 segments, height 40, radius pill, same style as the Play coach segmented control. Labels "10,000 · 100,000 · 1,000,000"; on phone "10k · 100k · 1M" with the full numbers in `aria-label`.
- **Seed:** number input height 44, radius 12, `tabular`, width 120. Next to it a ghost button "New seed" with the `Shuffle` icon 16.
- **Run:** primary, full width, height 52, radius 12, `text-headline`, `Play` icon 18. The hint below it is footnote.

### 4.2 Empty-state preset card
glass-2 flat, radius 20, padding 24. A 3px left border in `--accent` stands in for an accent edge (inner `box-shadow: inset 3px 0 0 var(--accent)`). Title `text-headline`, body `text-callout text-fg-muted`, primary button "Run this comparison".

### 4.3 Progress block (MI-08)
Replaces the Run area. Contents, top to bottom:
1. "Simulating…" `text-headline` + elapsed "0:07" `text-callout tabular fg-muted`, right-aligned.
2. **Progress bar:** Radix Progress, height 8, radius pill, track `--border-subtle`, indicator `--accent` moved by `transform: translateX(-(100 - p)%)` (MV-08). The value label above the bar on the right: "312,000 of 1,000,000 hands (31%)" `text-callout tabular`.
3. **Live rows**, one per strategy, height 40. Series swatch, then name (`text-callout`), then live "−0.48%" (`text-headline tabular`, right). Under the name sits a **live range bar**: 160 × 6 track, zero tick 1px `--chart-zero`, the 95% range band in series colour @ 24%, and a 6px point marker in series colour. The band narrows as hands accumulate (MV-08).
4. **Cancel:** secondary (glass) button, height 44, full width, `Square` icon 16.

### 4.4 Verdict (MI-09)
glass-2 flat, radius 20, padding 32 (24 phone).
- Line 1: the winner's name in a sentence, `text-title-2`. Bold names use weight 600, not a different colour.
- Line 2: the key number, `text-display tabular` (2.25rem on phone), colour `--success` if > 0 and `--text-primary` if ≤ 0 (losses aren't red). The sign is always shown, with a true minus.
- Line 3: comparison sentence, `text-body text-fg-muted`.
- Line 4: confidence sentence with an `Info` 16 icon, `text-callout text-fg-muted`.
- **"Too close to call":** line 2 shows "Too close to call" in `text-title-1` with no number highlight, and `Scale` icon 24.
- **Partial:** a "Partial" tag at the top-right (pill, height 24, `--warning` text, border `--warning` @ 40%), plus every number gets a trailing "*" footnote.
- No ShinyText here. The verdict must be calm and instantly readable; the count-up is enough.

### 4.5 Strategy cards with stat tiles
Grid: 2 columns at ≥ 1280px, otherwise 1. Gap 16. Each card is glass-2 flat, radius 20, padding 20, ordered best → worst.
- Header: series swatch (12px circle) + dash sample (24 × 2 SVG line in the series dash pattern) + name `text-headline`. Right: **"Best" badge** (pill, height 24, `bg-accent-soft`, `text-accent`, `Trophy` 14 + "Best") only when the ranges don't overlap.
- Best card emphasis: 1px `--accent` border + `inset 0 1px 0 var(--glass-highlight)`. No glow and no spotlight.
- **Stat tiles** (3 per card; grid of 3, or stacked on phone):

| Tile | Value (`text-title-1 tabular`) | Label (`text-callout fg-muted`) | Subtitle (`text-footnote fg-muted`) |
|---|---|---|---|
| EV | "+0.62%" | "Average per hand" | "95% range +0.41% to +0.83%" |
| House edge | "−0.62%" / "0.48%" per Vance's sign convention | "House edge" | "Casino's long-run advantage" |
| SD | "1.15 units" | "Swing per hand" | "Standard deviation" |

Tiles are separated by 1px `--border-subtle` vertical dividers (horizontal on phone); there are no nested panels. A term with a tooltip gets a dotted underline (1px `--text-secondary`, offset 3) plus a `CircleHelp` 14 button.

### 4.6 Bankroll chart (Recharts)
`.surface-solid`, radius 20, padding 20 (16 phone), chart height 360 desktop / 260 phone.
- Header: "Bankroll over hands" `text-title-2` + subtitle "Net units, same cards for every strategy" `text-callout fg-muted`. Right: ghost toggle "View as table" (`Table2` 16), which swaps the chart for a solid table with the same data.
- Series (max 4) are colour + dash + direct label:

| Series | Dark | Light | `strokeDasharray` |
|---|---|---|---|
| S1 | #60A5FA | #2563EB | none (solid) |
| S2 | #F59E0B | #B45309 | "6 4" |
| S3 | #A78BFA | #7C3AED | "2 3" |
| S4 | #2DD4BF | #0F766E | "10 3 2 3" |

Series order = order of selection in the config (S1 = first selected), and the same colour follows that strategy in every block.
- Main line: `strokeWidth 2`, `dot={false}`, `activeDot={{ r: 4, strokeWidth: 2, stroke: 'var(--surface-solid)' }}`. Optional sample paths (if Dex supplies them): same colour, `strokeWidth 1`, `strokeOpacity 0.14`, no tooltip.
- Direct labels at line ends: `text-callout` 600 in the series colour, with a 4px `--surface-solid` text halo (`paint-order: stroke; stroke: var(--surface-solid); stroke-width: 4px`). Nudge them vertically to avoid collisions (min gap 16). **No legend box.**
- Axes: `tick={{ fill: 'var(--text-secondary)', fontSize: 12 }}`, `axisLine={false}`, `tickLine={false}`. X label "Hands played" and Y label "Bankroll (units)" in footnote. Tick formatting through `Intl.NumberFormat` (compact on X: "250k").
- Grid: `CartesianGrid vertical={false} stroke="var(--chart-grid)"`. Zero line: `ReferenceLine y={0} stroke="var(--chart-zero)" strokeWidth={1}` + label "Break-even" in footnote.
- Tooltip: custom content, `--surface-solid-2`, radius 12, 1px `--border-strong`, padding 12, `text-callout tabular`. Rows: swatch, name, value. Keyboard access: the "View as table" alternative is the accessible path.
- Animation: MV-09c (draw-in) with `isAnimationActive={!reduced}`.

### 4.7 Comparison table
`.surface-solid`, radius 20, `overflow-x: auto` on phone, with the first column sticky (`--surface-solid` background).
- Header row height 40: `text-callout` 500 `fg-muted`, bottom border 1px `--border-subtle`. Body rows height 48 with a 1px `--border-subtle` divider. Numbers right-aligned and `tabular`.
- Columns: Strategy · EV per hand · 95% range · House edge · SD · Win / Loss / Push % · Net units.
- Best row: `box-shadow: inset 3px 0 0 var(--accent)` + the "Best" badge after the name.
- Meta line below the table (`text-footnote text-fg-subtle`, on solid): "Rules: 6 decks, S17, 3:2 · 100,000 hands · Seed 21 · 4.2 s".
- Closing footer line under the results (`text-footnote text-fg-muted`): "Simulated results. Winning in a simulation does not mean winning at a real table."

### 4.8 Error / unsupported panels
glass-2 flat, radius 20, padding 24, `TriangleAlert` 20 in `--warning` (not red). Then copy, then primary + secondary buttons. Details live in a `<details>` element with a mono 12px block on `--surface-solid`.

## 5. Themes
Dark: `--bg` #070B14 with #10233F glows. Light: #EEF2F7 with #DCE7F5 glows, white solid chart panels, chart series in the light set. Check both.

## 6. Checklist
- [ ] Verdict readable before any animation finishes (MI-09 rule: never typed out)
- [ ] EV always shown with its 95% range
- [ ] Every series is colour + dash + direct label, and a table fallback exists
- [ ] Colour-blind simulation (deuteranopia, protanopia, tritanopia) of the series set on both themes (Vera)
- [ ] Losses are not red; "Best" only when ranges don't overlap
- [ ] Simulation progress doesn't animate anything heavier than transform/opacity
