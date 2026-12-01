# Nova memory (curated)
- Providers (prefs, announcer, toasts, shell, simulation, game) sit above the router in src/App.tsx so a hand and a Lab run survive navigation.
- useShortcuts: only handle a key when that handler is passed. The shell instance once swallowed Space with preventDefault and broke Deal.
- deckofcardsapi.com is blocked (403) from this sandbox's proxy, so browser checks only show the image-fallback cards. Use ?shoe=local&seed=N.
- React Bits: fetch from raw.githubusercontent.com (the GitHub API is blocked). CountUp count mode needed an sr-only final value.
- Ace defaults: API back.png, Aurora ambience on in dark mode, Reduce transparency setting, house edge shown as a positive %, one blurred transient (toasts wait for the banner).
- Play bundle is about 219 KB gzip against a 200 KB budget. Motion and react-router are the bulk; flagged to Kai.
- Cards (Dr. Lee, 2026-12): readability first. Use the API PNG (card.image), never the SVG (small art, no corner index). Fan >= 0.55 so every corner shows. Card size comes from `.table-fit` (container-query units in theme.css), and the Play column is fit-to-viewport (`.play-fit`), so the action bar is never pushed off-screen. Verify with Playwright screenshots at 2000x1125, 1440x900, 1280x720 and 390x844, routing deckofcardsapi images to raw.githubusercontent.com/crobertsbmw/deckofcards/master/static/img/.
- Programmatic focus() on the action bar must use preventScroll, or the page scrolls the dealer under the sticky nav.

## 2026-12-01 card-readability F1/F2 + surrender
- `overflow-hidden` on an ancestor makes it the scroll container and silently kills `position: sticky`; use `overflow-clip` on .bg-felt.
- First-visit intro is an absolute overlay inside .table-fit and collapses on first deal; never let notices take table height (cards are height-fitted).
- Card floor (Ace for Dr. Lee): >= 120 px at width >= 1280, but 96 px when viewport height < 800.
- Radix tooltip opens on programmatic focus; preventDefault in TooltipTrigger onFocus unless `:focus-visible`.
- Dr. Lee wants late surrender ON by default: `prefs.lateSurrender` (default true) maps to PLAY_DEFAULT_RULES / DEFAULT_RULES; rules swap only at the next deal (`if (s.rules !== rules) s = createRound(rules)`).
- 5-button action bar: content-sized columns on md+ and no inline kbd below 2xl, or the controls row wraps at 1280 and costs ~84 px of table.
- Team console (/team, 2026-12): contract docs/architecture/team-console.md; code in src/ui/team (types, api, polling hook, markdown parser, mock) + src/components/team. Mock backend only via `?mock=1` in dev or a VITE_TEAM_MOCK=1 build (check prod dist has no createMockFetch). Screenshot recipe: build mock to scratchpad, `vite preview --outDir`, seed sessionStorage from /team (not /: GameProvider's card-API toast leaks into shots). Import Playwright by absolute path from scratchpad scripts.
- Responsive duplicates (e.g. status chip shown in two rows) break getByTestId: use getAllByTestId in tests.
- Harbor shares tests/unit/team/ for backend tests; don't touch his files there.
