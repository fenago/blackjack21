# Vera memory (curated)

- Sandbox: deckofcardsapi.com + live Netlify blocked. Serve card images from GitHub mirror (raw.githubusercontent.com/crobertsbmw/deckofcards/master/static/img/) via page.route; download with curl (Chromium/Node don't trust proxy CA by default). Cache: playwright/.cache/card-images.
- Port 4173 may be held by another agent's preview. Snapshot dist to playwright/.cache/dist-<label> and serve with tests/e2e/support/static-server.mjs on 4317/4318 + BASE_URL, so other agents' rebuilds can't change the build mid-run.
- Play flow: need a bet first ("Add 10" exact) or Deal is aria-disabled. Seeds (default rules): 1 = J,10 vs K; 7 = 5,3 (hit to 4 cards); 21 = 8,8 vs 8 (split).
- Test the first-visit intro state too: it caught the phone Deal-under-tab-bar bug and shrinks 1280x720 cards to 77px.
- Corner-index pixel check (ink in top-left 6-34% x 4-26%) reliably catches "tiny art, no index" card faces.
- Don't run git when the brief says so (also blocked by the classifier).
- 2026-12-01 card readability: FAIL after Nova's fix: F1 1280x720 cards <120px, F2 phone first-visit Deal under tab bar (both Nova).
