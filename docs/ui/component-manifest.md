# Component manifest (first draft)

Owner: Lumen. Nova installs **approved** rows only. Licences: `docs/ui/licenses.md`. Theming rules: tailwind-shadcn-theming skill. Tokens: `docs/ui/tokens.md`.

Environment: reactbits.dev and 21st.dev are blocked, and so is the GitHub API, but **raw.githubusercontent.com works**. Every React Bits path below was verified (HTTP 200) on 2026-12-01 against `DavidHDev/react-bits@main`, and the source was read for imports, props and reduced-motion handling. Install by copying the raw file (Option C of reactbits-sourcing):
```bash
mkdir -p src/components/reactbits/CountUp
curl -fsSL https://raw.githubusercontent.com/DavidHDev/react-bits/main/src/ts-tailwind/TextAnimations/CountUp/CountUp.tsx \
  -o src/components/reactbits/CountUp/CountUp.tsx
```
Add the header comment from licenses.md to the top of each copied file.

## A. Third-party components

| Component | Source | Raw URL (TS + Tailwind) | Author | Licence | Installed via | Location | Deps added | Status |
|---|---|---|---|---|---|---|---|---|
| CountUp | React Bits · Text Animations | https://raw.githubusercontent.com/DavidHDev/react-bits/main/src/ts-tailwind/TextAnimations/CountUp/CountUp.tsx | David Haz | MIT + Commons Clause | raw copy | src/components/reactbits/CountUp/CountUp.tsx | none (`motion` already installed: `animate`, `cubicBezier`, `useInView` from `motion/react`) | approved |
| ShinyText | React Bits · Text Animations | https://raw.githubusercontent.com/DavidHDev/react-bits/main/src/ts-tailwind/TextAnimations/ShinyText/ShinyText.tsx | David Haz | MIT + Commons Clause | raw copy | src/components/reactbits/ShinyText/ShinyText.tsx | none (React only) | approved |
| Aurora | React Bits · Backgrounds | https://raw.githubusercontent.com/DavidHDev/react-bits/main/src/ts-tailwind/Backgrounds/Aurora/Aurora.tsx | David Haz | MIT + Commons Clause | raw copy | src/components/reactbits/Aurora/Aurora.tsx | none (raw WebGL2, no ogl/three) | approved (lazy, optional) |
| SpotlightCard | React Bits · Components | …/src/ts-tailwind/Components/SpotlightCard/SpotlightCard.tsx | David Haz | MIT + Commons Clause | — | — | — | rejected: fails the purpose test (a pointer-following light has no meaning on a results card), adds a permanent rAF loop, hard-codes surface #111111. The winner gets the accent border + "Best" badge instead |
| DarkVeil | React Bits · Backgrounds | …/src/ts-tailwind/Backgrounds/DarkVeil/DarkVeil.tsx | David Haz | MIT + Commons Clause | — | — | — | candidate (alternative to Aurora if Dr. Lee prefers a veil look; same cost) |
| 21st.dev (any) | 21st.dev | — | per author | per component | — | — | — | **follow-up, install when network allows.** No 21st.dev component is required for the first draft. Candidates to evaluate later: a glass segmented control and a sonner-style toast stack. Each needs a per-author licence check |

### A1. CountUp: props and overrides
Use: bankroll (Play rail and phone top bar), banner payout, verdict number, stat-tile values.
```tsx
<CountUp
  from={prevValue}            // omit for Lab tiles (defaults to 0)
  to={value}                  // changing `to` re-animates from the current value (mid-count jumps are handled)
  duration={reduced ? 0 : duration.countUp}   // 0.9 s; seconds
  easing="standard"           // added by our override, see below
  mode="count"                // never "roll" (digit blur hurts readability)
  decimals={2}                // EV and %: 2; bankroll: 0
  separator=","
  prefix={value > 0 ? '+' : ''}   // EV only; bankroll has no sign
  suffix="%"                  // EV only
  trigger="load"              // Play; Lab tiles use trigger="view"
  className="tabular"
/>
```
Overrides Nova applies in the copied file, and records here when done:
1. Add `standard: cubicBezier(0.2, 0, 0, 1)` to `EASINGS` and to the `Easing` union (ease.standard). Keep the others.
2. Negative sign: render U+2212 "−" instead of "-" (number-format rule).
3. In-app reduced motion: the component only checks the OS media query, so we pass `duration={0}` when the Settings value is "On".
4. Keep the existing `sr-only` final-value span and the `aria-hidden` animated digits. Expose `data-motion-state` via `onStart`/`onEnd` on the wrapper.

### A2. ShinyText: props and overrides
Use: **only** the "Blackjack!" title in the result banner (MV-05). Never on numbers, never in the Lab.
```tsx
<ShinyText
  text="Blackjack!"
  color={tokenHex('--accent')}        // resolved hex: dark #E8C46A, light #7A590C
  shineColor={theme === 'dark' ? '#FFF3C4' : '#F3D78A'}
  speed={duration.celebrate}          // 1.2 s per sweep
  trigger="view"                      // one sweep when the banner mounts
  angle={115} shineWidth={40} softness={0.8} glow={0} bands={1}
  disabled={reduced}
  className="text-title-2"
/>
```
Overrides:
1. **Colours must be hex/rgb strings, not `var(--…)`.** The component resolves colours through a 2D canvas, which can't read CSS variables. Add a helper `tokenHex(name) = getComputedStyle(document.documentElement).getPropertyValue(name).trim()` in `src/ui/` and re-read it on theme change.
2. Forced colours: the text uses `-webkit-text-fill-color: transparent`, which can disappear. Under `@media (forced-colors: active)` render a plain `<span>`.
3. Reduced motion: the source already skips the sweep under the OS setting; `disabled={reduced}` covers the in-app setting. Add `.glow-accent` to the banner (static) in both cases.

### A3. Aurora: props and overrides
Use: the optional table ambience behind the Play felt, **dark theme only**. `position:absolute; inset:0; z-index:0; pointer-events:none; aria-hidden`.
```tsx
const Aurora = lazy(() => import('@/components/reactbits/Aurora/Aurora'));
// mount only if: theme==='dark' && !reduced && !lowPower && settings.ambience !== false
<Aurora
  colorStops={['#0F3D30', '#1F6B52', '#123F33']}   // felt hues only, never gold
  amplitude={0.6} blend={0.6} speed={0.25}
  glow={0.3} brightness={0.9} layers={1}
  opacity={0.35}
  mouseInteraction={false} intro={false}
  paused={isDealing || isFlipping || bannerVisible || route === '/lab'}
  dpr={Math.min(window.devicePixelRatio, 1.5)}
/>
```
- Contrast cap: with these stops the brightest composite is ≈ #154D3C, which is at or under `--felt-glow-cap` #174D3D (tokens.md section 7). **Vera must screenshot the peak frames** and confirm `--text-on-felt-secondary` stays ≥ 4.5:1.
- Built in: pauses when `document.hidden` or off-screen (IntersectionObserver), and freezes motion under the OS reduced-motion setting. We go further: we don't mount it at all when reduced.
- Low-power gate (performance-aware-design): `navigator.hardwareConcurrency <= 4` OR `navigator.connection?.saveData` OR sustained frame drops (< 45 fps for 2 s) means unmount and fall back to static `.bg-felt`.
- Load after first interaction or `requestIdleCallback`, never in the initial bundle. If WebGL2 is unavailable (`getContext('webgl2')` is null) it renders nothing, and the felt shows. That's fine.
- The colours must be hex (canvas parsing, as with ShinyText).

## B. Primitives Nova hand-builds (shadcn-style, `src/components/ui/`)
shadcn's licence is MIT. Patterns are hand-written (the registry is blocked) on the installed Radix packages + `class-variance-authority` + `tailwind-merge`. All primitives use the token utilities from tokens.md section 8 and the `.glass*` classes. Focus uses the global `:focus-visible` ring (don't override it). Disabled = `opacity-45` + `cursor-not-allowed` + a reason via `aria-describedby` where Juni specifies one.

| Primitive | Base | Variants / sizes (exact classes) | Notes |
|---|---|---|---|
| **Button** | `@radix-ui/react-slot` (asChild) | `primary`: `bg-accent text-accent-contrast hover:bg-accent-hover active:bg-accent-pressed shadow-button` · `glass`: `glass-1 glass-flat text-fg hover:bg-white/8` (light: `hover:bg-black/5`) · `ghost`: `bg-transparent text-fg hover:bg-white/6` · `destructive`: `bg-danger-fill text-white`. Sizes: `sm` h-9 px-3 text-callout rounded-md · `md` h-11 px-4 text-headline rounded-md · `lg` h-13 px-5 text-headline rounded-md · `icon` size-9 (44 on touch) rounded-md | Press: Motion `whileTap={{ scale: distance.pressScale }}` + `transition.press`; none when reduced. Optional `kbd` slot for the shortcut |
| **Card** (panel) | div | `glass` = `glass-2 glass-flat p-6` · `glass-blur` = `glass-2 p-6` · `solid` = `surface-solid p-5` · `well` = `glass-1 glass-flat card-well` | Header: title `text-title-2`, description `text-callout text-fg-muted` |
| **Tabs** | `@radix-ui/react-tabs` | List: `inline-flex h-9 p-1 rounded-full bg-[var(--glass-1-bg)]`. Trigger: `px-3.5 rounded-full text-callout data-[state=active]:bg-white/12 data-[state=active]:font-semibold` | Used for "Chart / Table" if needed; nav links reuse this look |
| **Select** | `@radix-ui/react-select` | Trigger: `h-11 rounded-md border border-border-strong bg-[var(--glass-1-bg)] px-3 text-body`. Content: `surface-solid rounded-md shadow-glass p-1`. Item: `h-10 px-3 rounded-sm data-[highlighted]:bg-white/8` + `Check` icon | Popover is solid (budget and legibility) |
| **Switch** | `@radix-ui/react-switch` | Root `h-7 w-12 rounded-full border border-border-strong bg-[var(--border-subtle)] data-[state=checked]:bg-accent`. Thumb `size-6 rounded-full bg-white shadow-button translate-x-0.5 data-[state=checked]:translate-x-5.5` | Thumb moves with `transition-transform duration-(--motion-dur-fast) ease-standard`. Hit area ≥ 44 via the label |
| **Slider** | `@radix-ui/react-slider` | Track `h-1.5 rounded-full bg-[var(--border-subtle)]`, Range `bg-accent`, Thumb `size-5 rounded-full bg-white border border-border-strong shadow-button` | Not used in Juni's draft flows. Build only if needed (bet amount alternative) |
| **Tooltip** | `@radix-ui/react-tooltip` | Content `bg-surface-2 text-fg text-callout rounded-md border border-border-subtle shadow-glass px-2.5 py-1.5 max-w-[260px]`, arrow `fill-[var(--surface-solid-2)]`, `sideOffset={8}`, `delayDuration={400}` | Solid, not glass (budget). Enter: opacity + scale 0.96 → 1, duration.fast |
| **Progress** | `@radix-ui/react-progress` | Root `h-2 rounded-full bg-[var(--border-subtle)] overflow-hidden`; Indicator `h-full bg-accent` with `style={{transform:`translateX(-${100-p}%)`}}` + `transition-transform duration-(--motion-dur-base) ease-standard` + optional sheen child | MV-08 |
| **ToggleGroup** (segmented) | `@radix-ui/react-toggle-group` type="single" | Root `inline-flex p-1 h-10 rounded-full bg-[var(--glass-1-bg)] border border-glass-border`; Item `px-3 rounded-full text-callout data-[state=on]:bg-accent-soft data-[state=on]:font-semibold` + `Check` 14 icon on the active item | Coach mode, Hands, Theme, Reduce motion. The selected state is a shape plus weight plus icon, not colour alone |
| **Dialog / Sheet** | `@radix-ui/react-dialog` | Overlay `scrim`; Content `glass-3 p-6` (desktop centred, w-[480px]) / phone `glass-3 rounded-b-none` bottom sheet | MV-10 |
| **Label** | `@radix-ui/react-label` | `text-callout text-fg-muted` | |
| **Checkbox** | native `<input type="checkbox">` (no Radix checkbox installed) | `appearance-none size-5 rounded-[6px] border border-border-strong checked:bg-accent` + an absolutely positioned `Check` icon | Used inside the Lab strategy cards (lab.md 4.1) |

App-specific components (built by Nova from the screen specs, no third-party code): PlayingCard, CardWell, TotalPill, ChipToken, BetCircle, ChipTray, ActionBar, ShoeMeter, ResultBanner, CoachHint, StatTile, LiveRangeBar, BankrollChart (Recharts), ComparisonTable, NavBar, TabBar, DisclaimerFooter.

## C. Icons
lucide-react 1.85.0 (installed, ISC). Default 20px, stroke 1.75; action bar 20; phone tab bar 24. Icons used (verified exports): Spade, FlaskConical, Settings, Sun, Moon, X, Plus, Hand, ChevronsUp, Split, Flag, Sparkles, CircleCheck, Equal, CircleMinus, CircleSlash, Lightbulb, WifiOff, Info, CircleHelp, Trophy, Scale, Play, Square, Shuffle, Table2, Check, ChevronDown, TriangleAlert, Keyboard. Every icon-only button needs an `aria-label` and a tooltip.

## D. Charts
Recharts 3.11.3 (installed by Kai, MIT). Styling: lab.md section 4.6.
