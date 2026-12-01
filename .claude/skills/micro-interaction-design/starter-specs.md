# Starter micro-interaction specs (Blackjack21)

## Contents
- MI-01 Card deal
- MI-02 Card flip (hole card reveal)
- MI-03 Chip bet
- MI-04 Action buttons (Hit / Stand / Double / Split)
- MI-05 Blackjack / win
- MI-06 Bust / loss / push
- MI-07 Coach hint
- MI-08 Simulation running
- MI-09 Results reveal
- MI-10 Error / fallback toast

Timing names refer to the token table in the motion-ux-principles skill.

## MI-01 Card deal
- **Feeling:** anticipation
- **Trigger:** Deal tapped, or a Hit
- **Rules:** cards travel from the shoe position to the target hand in deal order P, D, P, D(hole); input locked only until the last card lands
- **Feedback:** slide + slight rotation settle; hand total updates when each card lands
- **Timing:** duration.deal per card, stagger.deal between cards, ease.enter
- **Latency:** start the animation optimistically with face-down cards; flip to faces when API data arrives; if data is later than 1 s, show a subtle "shuffling…" shimmer on the shoe
- **Reduced motion:** cards appear in place with a duration.fast fade, in the same order
- **A11y:** announce "You: 10 of hearts, 6 of spades, 16. Dealer shows 9." via a polite live region
- **AC:** Given Deal, when 4 cards are dealt, then the total deal animation is ≤ 4 × (deal + stagger) and the Hit button is enabled within 100 ms after the last card lands

## MI-02 Card flip (hole card)
- **Trigger:** dealer's turn begins
- **Feedback:** 3D Y-axis flip; dealer total appears after the flip
- **Timing:** duration.flip, ease.standard
- **Reduced motion:** crossfade face-down → face-up, duration.fast

## MI-03 Chip bet
- **Feeling:** tactile confidence
- **Trigger:** tap a chip
- **Rules:** bet ≤ bankroll and within table limits; over-limit taps shake the chip (gentle) and show the limit text
- **Feedback:** press scale 0.96 → spring back; chip flies to bet circle and stacks; bet amount counts up
- **Timing:** duration.instant press, spring.bouncy travel
- **Reduced motion:** chip appears on stack; amount updates instantly
- **AC:** bet total updates within 100 ms of each tap; over-limit is explained in text, not only by motion

## MI-04 Action buttons
- **Rules:** only valid actions enabled; coach mode can highlight the optimal action *only if the user asked for hints-before*
- **Feedback:** press state duration.instant; disabled state explains why on focus/hover
- **Keyboard:** H Hit, S Stand, D Double, P Split, R Surrender (shown in tooltips)

## MI-05 Blackjack / win
- **Feeling:** delight
- **Feedback:** result banner on glass; blackjack gets a short gold shimmer/confetti burst; payout counts up into the bankroll
- **Timing:** duration.celebrate max; never blocks Deal
- **Reduced motion:** banner + static gold glow, no particles

## MI-06 Bust / loss / push
- **Feeling:** clear, not punishing
- **Feedback:** calm banner ("Bust — 23"); chips slide to dealer; push returns chips with a neutral tone
- **Timing:** duration.base; no shake, no red flashing

## MI-07 Coach hint
- **Trigger:** coach on and user makes a non-optimal move (or asks "Hint")
- **Feedback:** glass tooltip from the action bar: "Basic strategy: Stand on 16 vs 10? No — Hit (or surrender if allowed)." with a "Why?" link
- **Rules:** never blocks; dismiss on next action; max one hint per decision
- **Reduced motion:** appears without slide

## MI-08 Simulation running
- **Feeling:** trust it's working
- **Feedback:** progress bar with hands completed / total, live running EV with a widening-then-narrowing confidence band, estimated time left; Cancel always available
- **Timing:** update UI at most every 100–200 ms (throttle worker messages)
- **Reduced motion:** numbers update, no animated shimmer

## MI-09 Results reveal
- **Feeling:** "aha"
- **Feedback:** plain-language verdict first ("Hi-Lo earned +0.6% more per hand than Basic Strategy"), numbers count up, winner card gets a subtle highlight, charts draw in
- **Timing:** duration.countUp; stagger.list between result cards
- **Reduced motion:** final values shown immediately

## MI-10 Error / fallback toast
- **Trigger:** API slow > 3 s, 404 deck expired, network down
- **Feedback:** glass toast: "Card service is slow — switched to the built-in shoe. Your game continues." with Retry
- **Rules:** never lose the current hand; never show raw error codes as the main message
