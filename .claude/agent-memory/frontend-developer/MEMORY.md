# Nova memory (curated)
- Providers (prefs, announcer, toasts, shell, simulation, game) sit above the router in src/App.tsx so a hand and a Lab run survive navigation.
- useShortcuts: only handle a key when that handler is passed. The shell instance once swallowed Space with preventDefault and broke Deal.
- deckofcardsapi.com is blocked (403) from this sandbox's proxy, so browser checks only show the image-fallback cards. Use ?shoe=local&seed=N.
- React Bits: fetch from raw.githubusercontent.com (the GitHub API is blocked). CountUp count mode needed an sr-only final value.
- Ace defaults: API back.png, Aurora ambience on in dark mode, Reduce transparency setting, house edge shown as a positive %, one blurred transient (toasts wait for the banner).
- Play bundle is about 219 KB gzip against a 200 KB budget. Motion and react-router are the bulk; flagged to Kai.
