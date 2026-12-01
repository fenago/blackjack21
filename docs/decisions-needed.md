# Decisions Needed from Dr. Lee

Maintained by Ace (orchestrator). Each item: question, options, recommendation. None of these block the first draft: the team builds with the recommendation unless Dr. Lee says otherwise.

## D1. Insurance (raised by Morgan)
- **Question:** How is insurance handled in the first draft?
- **Options:** (a) never offered, always declined; (b) offered as a prompt; (c) offered only when coach/count is on.
- **Recommendation:** (a). Matches approved scope; Vance records it in the rules spec. Insurance UI goes to Later.

## D2. Surrender in the presets (raised by Morgan) - RESOLVED
- **Resolution (2026-12-01):** Dr. Lee: yes, offer surrender (late). Play table defaults to late surrender on (Settings toggle turns it off); the Lab adds preset `6d-s17-das-ls-32` (6D S17 DAS LS 3:2, house edge approx. 0.33%); Lab default stays `6d-s17-das-32`. Spec: docs/strategy/rules-spec.md section 5a.
- **Question:** The default rules have no surrender, but scope lists Surrender "when the rules allow". Should any preset allow it?
- **Options:** (a) none of the 3 presets allow surrender; button logic is built but stays hidden; (b) H17 variant includes late surrender (common pairing in real casinos); (c) add a late-surrender toggle.
- **Recommendation:** (b) if Vance agrees it is a realistic pairing, so surrender is demoable; otherwise (a). Toggle (c) is a Could.

## D3. Play bankroll, chips and table limits (raised by Morgan)
- **Question:** What does a Play session start with?
- **Recommendation:** Starting bankroll 1,000 play chips; chips 5, 10, 25, 100; table min 5, max 500; "Reset bankroll" when below the minimum. Session-only (no persistence).

## D4. Strategy definitions for Mimic the Dealer, Never Bust, Martingale, Hi-Lo ramp (raised by Morgan, Vance to define)
- **Recommendation:** Mimic = hit to 17 following the preset's S17/H17, never double/split/surrender. Never Bust = stand on any hard 12+, hit soft hands below soft 17, no doubles/splits. Martingale = Basic Strategy play, double the bet after a loss, reset after a win, capped at the table max (reset to 1 unit when the next bet would exceed it). Hi-Lo 1–8 ramp = Vance's bet-spread spec. All published in docs/strategy/.

## D5. Lab bankroll model (raised by Morgan)
- **Question:** Does a Lab run stop when a strategy "goes broke"?
- **Options:** (a) unlimited bankroll; chart shows cumulative net units; (b) fixed starting bankroll with ruin stop.
- **Recommendation:** (a) for the draft: keeps EV/CI comparable across strategies and fair for Martingale. Table max (500 units) still applies. Risk of ruin is Later.

## D6. 1M-hand runs on slower devices (raised by Morgan)
- **Question:** 1M hands × 4 strategies may take over a minute in the browser. Acceptable?
- **Recommendation:** Yes, with progress, cancel and a "may take longer" note. Only 100k has a hard target (≤ 10 s per strategy). Revisit if Vera measures > 2 minutes on a typical laptop.

## D7. Coach behavior on mistakes (raised by Morgan)
- **Recommendation:** Non-blocking: the action happens, then a flag shows the chart move. A "confirm before mistakes" mode is Later.

## Draft defaults set by Ace (Dr. Lee can override any of these)
- **Card back:** Deck of Cards API `back.png`. A branded card back is a later option.
- **Aurora table ambience:** on by default in dark mode on capable devices, with a Settings toggle.
- **Reduce transparency:** offered as a Settings toggle.
- **Pop-ups:** one blurred pop-up at a time; toasts wait for the result banner.
- **Stats:** house edge shown as a positive % (the house's advantage); EV per hand shown signed from the player's view.
- **Surrender (D2):** superseded, resolved above (late surrender on by default in Play; Lab preset `6d-s17-das-ls-32`).
