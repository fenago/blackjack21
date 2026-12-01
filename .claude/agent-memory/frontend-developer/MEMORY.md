# Nova memory (curated)
- Providers (prefs, announcer, toasts, shell, simulation, game) sit above the router in src/App.tsx so a hand and a Lab run survive navigation.
- useShortcuts: only handle a key when that handler is passed. The shell instance once swallowed Space with preventDefault and broke Deal.
- deckofcardsapi.com is blocked (403) from this sandbox's proxy, so browser checks only show the image-fallback cards. Use ?shoe=local&seed=N.
- React Bits: fetch from raw.githubusercontent.com (the GitHub API is blocked). CountUp count mode needed an sr-only final value.
- Ace defaults: API back.png, Aurora ambience on in dark mode, Reduce transparency setting, house edge shown as a positive %, one blurred transient (toasts wait for the banner).
- Play bundle is about 219 KB gzip against a 200 KB budget. Motion and react-router are the bulk; flagged to Kai.
- Cards (Dr. Lee, 2026-12): readability first. Use the API PNG (card.image), never the SVG (small art, no corner index). Fan >= 0.55 so every corner shows. Card size comes from `.table-fit` (container-query units in theme.css), and the Play column is fit-to-viewport (`.play-fit`), so the action bar is never pushed off-screen. Verify with Playwright screenshots at 2000x1125, 1440x900, 1280x720 and 390x844, routing deckofcardsapi images to raw.githubusercontent.com/crobertsbmw/deckofcards/master/static/img/.
- Programmatic focus() on the action bar must use preventScroll, or the page scrolls the dealer under the sticky nav.
