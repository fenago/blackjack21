# Design tokens (v1, first draft)

Owner: Lumen. Code: `src/ui/theme.css` (CSS variables, glass, focus, motion vars) and `src/ui/motion.ts` (Motion presets). **No hard-coded colours, sizes or timings in components.** Change this file first, then both code files, then re-run the contrast check (section 7).

Theme switch: `<html data-theme="dark">` is the default. Settings "Match system" is resolved in JS to `dark` or `light`, and the attribute is always set. Overrides: `data-motion="reduced|full"` and `data-transparency="reduced|full"` (absent = follow the OS).

## 1. Colour

| Token | Dark (default) | Light | Use |
|---|---|---|---|
| --bg | #070B14 | #EEF2F7 | page background (Lab, nav area) |
| --bg-elevated | #0C1220 | #F7F9FC | page sections |
| --lab-glow | #10233F | #DCE7F5 | Lab radial glows (`.bg-lab`) |
| --felt-from | #0F3D30 | #E1EEE7 | table centre |
| --felt-to | #06140F | #BFD9CC | table edge |
| --felt-glow-cap | #174D3D | #E1EEE7 | brightest pixel allowed behind text (Aurora limit) |
| --felt-vignette | black 45% | ink 6% | edge darkening |
| --surface-solid | #121A2A | #FFFFFF | glass fallback, chart and table panels |
| --surface-solid-2 | #18223A | #F4F6FA | tooltips, popovers |
| --text-primary | #F5F7FA | #0B1220 | body text |
| --text-secondary | #F5F7FA @ 72% | #0B1220 @ 68% | supporting text (OK on glass and felt) |
| --text-tertiary | #F5F7FA @ 56% | #0B1220 @ 62% | **solid surfaces only** (captions, table meta) |
| --text-on-felt | #F5F7FA | #0B1220 | labels placed directly on the felt |
| --text-on-felt-secondary | @ 72% | @ 68% | "Dealer", "Shows 9" on felt |
| --accent | #E8C46A | #7A590C | primary action, active hand, blackjack. **Light: never as text directly on felt** |
| --accent-hover / -pressed | #F0D488 / #D4AE52 | #8A6410 / #6A4D0A | button states |
| --accent-contrast | #1A1406 | #FFFFFF | text on accent fill (10.9:1 / 6.2:1) |
| --accent-soft | accent @ 16% | accent @ 12% | selected segment, "Best" badge bg |
| --accent-glow | #E8C46A @ 35% | #B8860B @ 28% | blackjack static glow |
| --success | #4ADE80 | #166534 | win text and icon |
| --success-soft | @ 14% | @ 10% | win badge bg |
| --danger | #FCA5A5 | #B91C1C | destructive text only. **Never for losses** |
| --danger-fill | #DC2626 | #B91C1C | destructive button fill (white text) |
| --warning | #FCD34D | #92400E | "Partial" tag, offline badge text |
| --info | #93C5FD | #1D4ED8 | coach, links |
| --info-soft | @ 14% | @ 10% | coach hint icon bg |
| --border-subtle | white 10% | ink 10% | dividers |
| --border-strong | white 45% | ink 48% | ≥ 3:1 boundaries, reduced-transparency borders, inputs |
| --focus-ring | #7DD3FC | #0369A1 | 2px solid + 2px offset |
| --scrim | #070B14 @ 55% | #0B1220 @ 30% | behind sheets |

"ink" = #0B1220. Dark status colours are the 300-weights (not 400) because 400-weights failed 4.5:1 on glass over the felt.

### Casino chips, cards, charts
| Token | Dark | Light | Notes |
|---|---|---|---|
| --chip-5 / -25 / -100 / -500 | #B3362F / #2B6694 / #1F2633 / #6A4B9E | same | white label ≥ 6:1 on each; 25 is blue (not green) so it reads on the felt |
| --chip-stripe | white 85% | same | edge stripes. 100-chip uses `--accent` stripes |
| --chip-ring | white 55% | ink 35% | 1px outer edge, the boundary vs felt |
| --card-face | #FFFFFF | #FFFFFF | behind card images |
| --card-border | none | ink 14% | white card on pale felt needs an edge |
| --suit-red / --suit-black | #C62828 / #111827 | same | text fallback card only (5.6:1 / 17.7:1 on white) |
| --chart-1..4 | #60A5FA · #F59E0B · #A78BFA · #2DD4BF | #2563EB · #B45309 · #7C3AED · #0F766E | ≥ 3:1 on panel. Also dash pattern + direct label |
| --chart-grid | text 12% | ink 10% | horizontal gridlines |
| --chart-zero | text 40% | ink 40% | zero / break-even line |

## 2. Glass

| Level | Use | Dark bg | Light bg | Blur | Saturate | Radius |
|---|---|---|---|---|---|---|
| glass-1 (thin) | card wells, total pills, chip tray, badges | rgb(20 28 44 / .40) | rgb(255 255 255 / .45) | 12px | 140% | 12 |
| glass-2 (regular) | nav, tab bar, action bar, rail, Lab panels | rgb(20 28 44 / .55) | rgb(255 255 255 / .60) | 20px | 160% | 20 |
| glass-3 (thick) | sheets, toasts, coach hint, result banner | rgb(20 28 44 / .72) | rgb(255 255 255 / .75) | 32px | 180% | 28 |

All levels share these values:

| Value | Dark | Light |
|---|---|---|
| Border | 1px `--glass-border` (white 18%) | ink 8% |
| Inset specular edge | `inset 0 1px 0 --glass-highlight` (white 22%) | white 80% |
| Sheen layer `--glass-sheen` | linear-gradient(180deg, white 7% → 0 at 48%) | white 35% → 0 at 50% |
| Shadow `--elev-glass` | 0 8px 32px black 35% | 0 8px 24px rgb(15 23 42 / .12) |

**Why navy-tinted dark glass:** white-tinted glass brightens the panel, and that lowers contrast for light text. With a white tint, `--text-secondary` and the status colours fell to 3.3–4.4:1 over the felt highlight. The navy tint keeps every pair at ≥ 4.6:1 (section 7).

**Blur rule (performance):** `backdrop-filter` goes only on surfaces that have moving or scrolling content behind them: nav, tab bar, action bar, sticky Run bar, sheets, toasts, coach hint and result banner. Static surfaces over the smooth felt or Lab gradient use **`.glass-flat`**, which keeps the same tint, edge and sheen with no blur. Over a smooth gradient the two look identical, and flat glass is free. Budget: ≤ 4 blurred elements on screen, ≤ 2 stacked, and at most one transient (banner, hint or toast) blurred at a time.

**Fallbacks:**
- No `backdrop-filter` support: `--glass-fallback-bg` (dark #121A2A @ 92%, light white @ 94%).
- `prefers-reduced-transparency`, `prefers-contrast: more` or `data-transparency="reduced"`: solid `--surface-solid` with a `--border-strong` border.
- `forced-colors`: Canvas/CanvasText with a 1px border, and no shadows.

Classes: `.glass` (= level 2), `.glass-1`, `.glass-2`, `.glass-3`, modifier `.glass-flat`, `.surface-solid`, `.scrim`, `.bg-felt`, `.bg-lab`.

## 3. Typography
System stack `--font-stack` (`ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif`). Never bundle SF Pro. Numbers use `.tabular` (tnum + lnum).

| Token | Size / line height | Weight | Use |
|---|---|---|---|
| display | 3rem / 1.1 | 600 | Lab verdict number, bankroll on desktop |
| title-1 | 2rem / 1.2 | 600 | screen titles, stat-tile values |
| title-2 | 1.5rem / 1.25 | 600 | panel titles, result banner title |
| headline | 1.125rem / 1.35 | 600 | hand totals, button labels |
| body | 1rem / 1.5 | 400 | text |
| callout | 0.875rem / 1.4 | 500 | chips, captions, tooltips, table headers |
| footnote | 0.75rem / 1.4 | 400 | disclaimer, axis ticks (minimum 12px) |

Letter-spacing: display and title-1 −0.02em, title-2 −0.01em, the rest 0. Number formats: EV is signed with 2 decimals and a true minus (`+0.42%`, `−0.50%`); bankroll is shown in "units" with no currency sign; thousands use `Intl.NumberFormat`.

## 4. Spacing, radius, layout, z-index
- Spacing (4-pt): 4 · 8 · 12 · 16 · 24 · 32 · 48 · 64 (`--space-1..16`). Tailwind v4's default `--spacing: 0.25rem` matches, so `p-4` = 16px.
- Radius: sm 8 · md 12 · lg 20 · xl 28 · pill 999. Card corner = 5.5% of card width.
- Layout: nav 56 · phone tab bar 64 + `env(safe-area-inset-bottom)` · action bar 72 · content max 1200 · Play rail 320 · Lab config column 380 · touch target ≥ 44.
- Card width `--card-w`: phone 72 · ≥ 640px 92 · ≥ 1024px 112 · phone with 3–4 split hands 56. Aspect 226/314. Fan offset `--card-fan` 0.40 (0.36 with 3–4 split hands on phone).
- Chip `--chip-size`: 48 phone · 52 tablet · 56 desktop. Bet circle 88 / 104 desktop.
- z-index: base 0 · table 10 · cards 20 · controls 30 · toast 40 · sheet 50 · modal 60.

## 5. Elevation
| Token | Dark | Light |
|---|---|---|
| --elev-glass | 0 8px 32px rgb(0 0 0/.35) | 0 8px 24px rgb(15 23 42/.12) |
| --elev-button | 0 1px 2px rgb(0 0 0/.25) | 0 1px 2px rgb(15 23 42/.10) |
| --elev-card | 0 1px 2px rgb(0 0 0/.35), 0 4px 12px rgb(0 0 0/.30) | 0 1px 2px rgb(15 23 42/.16), 0 4px 12px rgb(15 23 42/.12) |
| --elev-card-lift | 0 14px 28px rgb(0 0 0/.40) (on `::after`, animate **opacity**) | 0 14px 28px rgb(15 23 42/.20) |
| --elev-chip | 0 2px 0 rgb(0 0 0/.35), 0 4px 10px rgb(0 0 0/.30) | 0 2px 0 rgb(15 23 42/.20), 0 4px 10px rgb(15 23 42/.16) |

## 6. Motion (mirror of motion-ux-principles; do not edit values here first)
| Token | CSS var | motion.ts | Value |
|---|---|---|---|
| duration.instant | --motion-dur-instant | duration.instant | 100ms |
| duration.fast | --motion-dur-fast | duration.fast | 150ms |
| duration.base | --motion-dur-base | duration.base | 250ms |
| duration.deal | --motion-dur-deal | duration.deal | 300ms |
| duration.flip | --motion-dur-flip | duration.flip | 400ms |
| duration.slow | --motion-dur-slow | duration.slow | 400ms |
| duration.countUp | --motion-dur-count-up | duration.countUp | 900ms |
| duration.celebrate | --motion-dur-celebrate | duration.celebrate | 1200ms max |
| stagger.deal / list | --motion-stagger-deal / -list | stagger.deal / list | 120 / 60ms |
| ease.standard | --motion-ease-standard | ease.standard | cubic-bezier(0.2, 0, 0, 1) |
| ease.enter | --motion-ease-enter | ease.enter | cubic-bezier(0, 0, 0.2, 1) |
| ease.exit | --motion-ease-exit | ease.exit | cubic-bezier(0.4, 0, 1, 1); exit ≈ 75% of enter (`exitOf()`) |
| spring.snappy / bouncy / gentle | (JS only) | spring.* | 400/30 · 260/18 · 170/26 (stiffness/damping) |

Visual distances (`distance.*` in motion.ts, `--motion-*` in CSS): action press 0.97, chip press 0.96, deal rotate from −8°, deal scale from 0.92, settle jitter ±1.5°, flip perspective 800px, chip stack offset 2px, active split hand lift −8px, rises: sheet 24, banner 12, hint 8, list 12, toast 12. Under reduced motion the CSS vars go neutral (scale 1, 0px, 0deg) and durations collapse to `fast` (count-up and celebrate go to 0).

## 7. Contrast verification (WCAG 2.2 AA)
Method: alpha-composited worst case (sRGB relative luminance). **Dark** worst case = text on glass over `--felt-glow-cap` #174D3D. **Light** worst case = glass over `--felt-to` #BFD9CC. Vera re-measures on screenshots, including Aurora frames.

| Pair | Dark worst | Light worst | Need |
|---|---|---|---|
| text-primary on glass-1 / -2 / -3 | ≥ 12.9 | ≥ 14.5 | 4.5 |
| text-secondary on glass-1/2/3 | ≥ 6.8 | ≥ 5.8 | 4.5 |
| text-on-felt-secondary on raw felt | 5.55 | 5.23 | 4.5 |
| accent text on glass | ≥ 7.2 | ≥ 4.6 | 4.5 |
| success / danger / info / warning on glass | ≥ 6.5 each | ≥ 4.6 each | 4.5 |
| accent-contrast on accent fill | 10.9 | 6.2 | 4.5 |
| text-tertiary on surface-solid | 5.84 | ≥ 4.5 | 4.5 |
| focus ring vs glass / felt | ≥ 4.4 | ≥ 3.7 | 3 |
| border-strong vs surface | 4.45 | 3.35 | 3 |
| chart series vs panel | ≥ 6.4 | ≥ 5.0 | 3 |
| chip label (white) on chip | ≥ 6.0 | same | 4.5 |
| chip ring vs felt | 9.2 | 6.5 | 3 |

Known **fails, which are therefore rules**: (a) light `--accent` as text directly on `--felt-to` = 4.3, so gold text goes on glass or solid only. (b) The white-tinted dark glass from the skill default was rejected (section 2). (c) Aurora frames brighter than #174D3D break dark-theme contrast, so the props in the component manifest are capped.

## 8. Tailwind v4 mapping (paste into the main CSS entry, after the imports)
The scaffold uses Tailwind **v4** (`@tailwindcss/vite`). Use `@theme inline` for theme-dependent tokens, so utilities read our live variables. Static scales use plain `@theme` with literal values. Do not map a variable to itself (for example `--radius-lg: var(--radius-lg)`); that is why our raw tokens use different names (`--elev-*`, `--motion-*`, `--font-stack`).

```css
@import "tailwindcss";
@import "./ui/theme.css";

@custom-variant dark (&:where([data-theme="dark"], [data-theme="dark"] *));

@theme inline {
  --font-sans: var(--font-stack);
  --font-mono: var(--font-stack-mono);

  --color-bg: var(--bg);
  --color-surface: var(--surface-solid);
  --color-surface-2: var(--surface-solid-2);
  --color-fg: var(--text-primary);
  --color-fg-muted: var(--text-secondary);
  --color-fg-subtle: var(--text-tertiary);
  --color-on-felt: var(--text-on-felt);
  --color-on-felt-muted: var(--text-on-felt-secondary);
  --color-accent: var(--accent);
  --color-accent-hover: var(--accent-hover);
  --color-accent-pressed: var(--accent-pressed);
  --color-accent-contrast: var(--accent-contrast);
  --color-accent-soft: var(--accent-soft);
  --color-success: var(--success);
  --color-success-soft: var(--success-soft);
  --color-danger: var(--danger);
  --color-danger-fill: var(--danger-fill);
  --color-warning: var(--warning);
  --color-info: var(--info);
  --color-info-soft: var(--info-soft);
  --color-border-subtle: var(--border-subtle);
  --color-border-strong: var(--border-strong);
  --color-glass-border: var(--glass-border);
  --color-focus: var(--focus-ring);
  --color-chart-1: var(--chart-1);
  --color-chart-2: var(--chart-2);
  --color-chart-3: var(--chart-3);
  --color-chart-4: var(--chart-4);
  --color-chart-grid: var(--chart-grid);
  --color-chart-zero: var(--chart-zero);

  /* shadcn names (aliased in theme.css section 4) */
  --color-background: var(--background);
  --color-foreground: var(--foreground);
  --color-card: var(--card);
  --color-card-foreground: var(--card-foreground);
  --color-popover: var(--popover);
  --color-popover-foreground: var(--popover-foreground);
  --color-primary: var(--primary);
  --color-primary-foreground: var(--primary-foreground);
  --color-secondary: var(--secondary);
  --color-secondary-foreground: var(--secondary-foreground);
  --color-muted: var(--muted);
  --color-muted-foreground: var(--muted-foreground);
  --color-destructive: var(--destructive);
  --color-border: var(--border);
  --color-input: var(--input);
  --color-ring: var(--ring);

  --shadow-glass: var(--elev-glass);
  --shadow-button: var(--elev-button);
  --shadow-card: var(--elev-card);
  --shadow-chip: var(--elev-chip);

  --ease-standard: var(--motion-ease-standard);
  --ease-enter: var(--motion-ease-enter);
  --ease-exit: var(--motion-ease-exit);
}

@theme {
  --radius-sm: 8px;
  --radius-md: 12px;
  --radius-lg: 20px;
  --radius-xl: 28px;

  --text-display: 3rem;      --text-display--line-height: 1.1;   --text-display--font-weight: 600;   --text-display--letter-spacing: -0.02em;
  --text-title-1: 2rem;      --text-title-1--line-height: 1.2;   --text-title-1--font-weight: 600;   --text-title-1--letter-spacing: -0.02em;
  --text-title-2: 1.5rem;    --text-title-2--line-height: 1.25;  --text-title-2--font-weight: 600;   --text-title-2--letter-spacing: -0.01em;
  --text-headline: 1.125rem; --text-headline--line-height: 1.35; --text-headline--font-weight: 600;
  --text-body: 1rem;         --text-body--line-height: 1.5;
  --text-callout: 0.875rem;  --text-callout--line-height: 1.4;   --text-callout--font-weight: 500;
  --text-footnote: 0.75rem;  --text-footnote--line-height: 1.4;
}
```
Resulting utilities: `bg-surface`, `text-fg`, `text-fg-muted`, `text-on-felt`, `bg-accent text-accent-contrast`, `text-success`, `border-glass-border`, `ring-focus`, `shadow-glass`, `ease-enter`, `rounded-lg` (20px), `text-headline`, and the shadcn set (`bg-primary`, `text-muted-foreground`, `ring-ring` …). For durations use `duration-(--motion-dur-fast)`. Breakpoints stay at the Tailwind defaults (`sm` 640, `md` 768, `lg` 1024).

**shadcn:** the primitives are hand-built, so there is no `shadcn init`. If a generated `:root { --background: oklch(...) }` block ever appears, delete it, because `theme.css` section 4 is the source.

## Change log
- v1 (first draft): initial set. Deviations from the skill defaults, each backed by the contrast numbers in section 7: navy-tinted dark glass; light felt changed from dark green to pale sage; light accent #A87A12 → #7A590C; dark status colours moved to 300-weights; `--border-strong` raised to 45% / 48%; `.glass-flat` added for the blur budget.
