---
name: ux-acceptance-criteria
description: Converts Blackjack21 UX flows, states and micro-interaction specs into testable Given/When/Then acceptance criteria with measurable thresholds (timing, tap counts, announcements, reduced motion) in docs/ux/acceptance-criteria.md for Vera to automate. Use when a UX spec is ready for build or test, when writing UX definition-of-done, or when QA needs pass/fail rules for experience quality.
---

# UX acceptance criteria (Juni → Vera)

Output: `docs/ux/acceptance-criteria.md`, grouped by flow, each criterion with an ID.

## Format
```markdown
### AC-PLAY-04 Deal responsiveness  (flow: play-hand, MI-01)
Given the Play screen is idle with a valid bet
When the user activates Deal
Then visible feedback starts within 100 ms
And four cards are shown within 1.5 s (API) or 1.0 s (local shoe)
And the action bar receives focus when the last card lands
And a screen reader announces both hands
Measure: Playwright timing + axe + live-region text
```

## Rules for good criteria
- **Observable and measurable**: numbers (ms, taps, %), exact copy, or a pass/fail state. Ban "feels smooth", "intuitive".
- One behavior per criterion; link the source spec (flow file, MI-xx, state row).
- Include the reduced-motion variant as its own criterion.
- Include at least one error-path criterion per flow.
- Thresholds come from the token table (motion-ux-principles) and Morgan's success metrics — don't invent new ones silently.

## Minimum set per flow
```
- [ ] Happy path
- [ ] Each error/fallback state
- [ ] Keyboard-only path
- [ ] Screen-reader announcements
- [ ] Reduced-motion variant
- [ ] Phone viewport (390 px wide) layout
```
## Validate → fix → repeat
Ask Vera to confirm each criterion is automatable or manually checkable; rewrite any she flags as ambiguous.

Handoff: Vera (test suites), Morgan (definition of done), Ace (status).
