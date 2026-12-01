# Component shortlist (first draft) — for Lumen

Owner: Juni proposes; **Lumen picks**, themes and runs the license check. Nova installs only what Lumen's manifest lists.

**Sourcing note:** 21st.dev and reactbits.dev are blocked in this environment. React Bits source is reachable on GitHub: `DavidHDev/react-bits`, path `src/ts-tailwind/<Category>/<Name>/` (use the TS + Tailwind variant). The component names below were confirmed as folder names in that tree on 2026-12-01; I have not read their source, so props, dependencies (e.g. `ogl`, `three`, `motion`, `gsap`) and reduced-motion support still need checking. No 21st.dev candidates were opened, so none are listed. Use shadcn/ui for standard controls.

Scoring (1–3 each): Fit · Restraint · A11y · Weight · Stack. Keep ≥ 10/15. A11y/Weight scores are provisional until source is read.

## React Bits candidates
| For | Component | Path | Why | Concerns / verify | Score |
|---|---|---|---|---|---|
| MI-11 count-ups, MI-09 | **CountUp** | TextAnimations/CountUp | Exactly the count-up rule; bankroll and Lab numbers | Must honor reduced motion (show final value); final value in accessible text; separators/sign/decimals support | 14 |
| MI-11 alt | **Counter** | Components/Counter | Rolling-digit look for bankroll | Rolling digits are busier; check SR output | 11 |
| Lab strategy cards, preset card | **SpotlightCard** | Components/SpotlightCard | Subtle pointer-follow light suits calm glass | Pointer-only effect: purely decorative, off in reduced motion; must not lower text contrast | 13 |
| Lab "Best" card (optional) | **TiltedCard** | Components/TiltedCard | Gentle tilt for one winner moment | Tilt is movement: disable in reduced motion and on touch; may be too playful, keep tiny angle | 10 |
| App background | **SoftAurora** or **Aurora** | Backgrounds/SoftAurora, Backgrounds/Aurora | Slow, low-contrast glow behind glass | Likely WebGL: lazy-load, pause during deal/results, static gradient fallback in reduced motion and low-power | 11 |
| App background alt | **Silk** / **Iridescence** / **DarkVeil** | Backgrounds/… | Calm flowing textures | Same WebGL concerns; pick one only | 10 |
| Results/strategy cards entering | **AnimatedContent** or **FadeContent** | Animations/AnimatedContent, Animations/FadeContent | Simple enter animation for stagger.list | Make sure it accepts our tokens and is scroll-independent | 12 |
| Glass surfaces (evaluate only) | **GlassSurface** | Components/GlassSurface | Ready glass panel | May conflict with Lumen's own glass recipe; prefer our tokens if heavy | 10 |
| Win/Blackjack shimmer (optional) | **ShinyText** | TextAnimations/ShinyText | Brief shimmer on "Blackjack!" text | Must run once, not loop; off in reduced motion | 10 |

**Avoid for this product** (not calm, or distracting during play): Balatro, Hyperspeed, LetterGlitch, FaultyTerminal, SplashCursor, cursor-follow effects, ClickSpark on game buttons, any looping text effect.

## Build with shadcn/ui (no animation library needed)
| Need | Pattern |
|---|---|
| Settings / Shortcuts / About sheets | Sheet (Dialog) with focus trap |
| Coach mode, theme, hands count | ToggleGroup (segmented) |
| Strategy picks | Checkbox cards |
| Notices (MI-10) | Toast (e.g. Sonner) with polite announcement |
| Sim progress (MI-08) | Progress |
| Disabled-action reasons | Tooltip + `aria-describedby` text |
| Comparison table | Table |
| Bankroll chart | Lumen/Kai to pick a chart lib (Recharts-style); must support a table alternative |

## Not sourced (custom, Nova builds)
Card deal travel, hole-card flip, chip travel/stack: game-specific, build with Motion using our tokens.
