# Screen spec: App shell (top nav, phone tab bar, footer, sheets)

Owner: Lumen. Structure from Juni's `docs/ux/ia.md`. Applies to Play and Lab.

## Top nav (≥ 768px)
- `<header>` sticky top 0, z 30, height 56, full width. **glass-2 with blur** (content scrolls under it). Radius 0, bottom border only (1px `--glass-border`), no side or top border; `--elev-glass` is replaced by `0 1px 0 var(--glass-border)`.
- Inner container max-width 1200 + 64, padding-x 24 (32 at ≥ 1280), `display:flex; align-items:center; gap:24`.
- **Wordmark:** lucide `Spade` 20px filled `--accent` (`fill="currentColor"`) + "Blackjack21" `text-headline` 600, letter-spacing −0.01em. It is a link to `/`. No Apple-like glyphs.
- **Nav links** (Play · Strategy Lab): segmented pill group, height 36, padding 4, bg `--glass-1-bg`, radius pill. Item padding-x 14, `text-callout` 500. **Current:** a bg `rgb(255 255 255 / .12)` pill (light theme: white with `--elev-button`) + weight 600 + `aria-current="page"`. That makes the current state shape plus weight, not colour alone. Hover: bg `rgb(255 255 255 / .06)`, duration.fast.
- **Lab progress badge:** after "Strategy Lab", a pill of height 20, padding-x 8, `text-footnote tabular`, bg `--accent-soft`, text `--accent`: "42%". When finished it reads "Results ready" with a `CircleCheck` 12.
- **Right side:** theme quick toggle (icon button 36 × 36, `Sun` / `Moon`, tooltip "Theme: Dark"), then Settings (`Settings` icon button 36 × 36). Icon buttons are ghost, radius 12, 20px icons with stroke 1.75, and each has an `aria-label` and a tooltip.

## Phone (< 768px)
- **Top bar:** height 48, glass-2 blur, wordmark + (Play only) bankroll `text-headline tabular` + Settings icon button 44 × 44.
- **Bottom tab bar:** fixed, height 64 + `env(safe-area-inset-bottom)`, glass-2 blur, top border 1px `--glass-border`, z 30. Two tabs, equal width. Icon 24 (`Spade` Play, `FlaskConical` Lab) above a label `text-footnote` 500. Current tab: icon and label in `--text-primary` at weight 600, plus a 4 × 20 accent bar above the icon. Other tabs use `--text-secondary`. The Lab badge is a 20px pill at the icon's top-right.

## Disclaimer footer (every screen)
- `<footer>` in the page flow (not fixed), padding 16 × 24, centred, `text-footnote text-fg-muted` (Play: `text-on-felt-muted`, because it sits on the felt).
- Copy (Juni's): "Educational simulator. No real money." · link "About & disclaimer" (underlined, `--info`, opens the sheet).
- Desktop height 40, separated from content by 32. Phone: one line, 28px; on Play it sits above the chip tray.

## Sheets (Settings, Shortcuts, About & disclaimer)
- `.scrim` full screen (z 50) + sheet **glass-3 blur**, z 50.
- Desktop: centred dialog, width 480 (Shortcuts 560), radius 28, padding 24. Header: title `text-title-2` + close `X` icon button 36.
- Phone: bottom sheet, full width, radius 28 28 0 0, max-height 90dvh, a 36 × 4 grab handle (`--border-strong`, radius pill, 8px from top), padding 16 + safe area.
- Settings rows: height 56, label `text-body` + control right, dividers `--border-subtle`. Theme and Reduce motion use toggle-groups. "Reset bankroll" is a secondary button; its confirm uses `--danger-fill` (destructive).
- Motion: MV-10 (sheet).

## Tooltips
Solid `--surface-solid-2`, radius 12, padding 6 × 10, `text-callout`, 1px `--border-subtle`, `--elev-glass`, max-width 260, side offset 8, arrow 8px. Shortcut keys are shown as `kbd`. Delay: open after 400ms on hover, immediately on focus.
