# Lumen memory (curated)

## Decisions (v1 tokens, 2026-12-01)
- Dark glass is NAVY-tinted rgb(20 28 44 / .40/.55/.72), not white: white tint dropped secondary/status text < 4.5:1 over felt highlights.
- Light theme felt is pale sage #E1EEE7 -> #BFD9CC (dark-green felt failed every status colour on light glass). Light accent #7A590C; never as text directly on felt.
- Dark status colours use 300-weights (#FCA5A5, #93C5FD) for text on glass.
- Blur only where content moves/scrolls behind; static surfaces use .glass-flat (budget <= 4 blurred, 1 transient at a time). Tooltips solid.
- React Bits picks: CountUp, ShinyText (Blackjack title only), Aurora (dark only, lazy, capped stops). SpotlightCard rejected.

## Environment pitfalls
- reactbits.dev, 21st.dev and api.github.com blocked; raw.githubusercontent.com works. RB path pattern: src/ts-tailwind/<Category>/<Name>/<Name>.tsx. License: LICENSE.md at repo root.
- RB ShinyText/Aurora parse colours via canvas: pass hex, not var(--x).
- Tailwind v4: never map a theme var to itself in @theme inline; raw tokens use --elev-*, --motion-*, --font-stack. Compile-test with @tailwindcss/node compile() from a scratch dir symlinked to node_modules.
- Contrast script approach: alpha-composite worst-case bg (felt-glow-cap) then WCAG ratio; keep numbers in tokens.md section 7.

## Open with Dr. Lee / Juni
- Card back (API back.png vs branded), Aurora default-on, Reduce-transparency setting, MV-12 table-clear behaviour.
