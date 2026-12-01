---
name: micro-interaction-design
description: Specifies Blackjack21 micro-interactions using Dan Saffer's model (trigger, rules, feedback, loops and modes) plus a reduced-motion variant and testable acceptance criteria, and maintains docs/ux/micro-interactions.md. Use when designing card deals, flips, chip bets, button presses, win, bust or blackjack moments, coach hints, simulation progress, result reveals, toasts, or any small animated feedback moment.
---

# Micro-interaction design (Juni)

Output: `docs/ux/micro-interactions.md` (one spec per moment). Juni defines **behavior and feeling**; Lumen adds the visual motion spec (motion-visual-design); Nova builds it.

Starter specs for the whole backlog: [starter-specs.md](starter-specs.md). Copy them into the deliverable and refine.

## Spec template (use for every micro-interaction)
```markdown
### MI-03 Chip bet
- **Intended feeling:** tactile confidence
- **Trigger:** user taps a chip (user-initiated) | system event (system-initiated)
- **Rules:** what happens, constraints (bet ≤ bankroll, table min/max), what's disabled meanwhile
- **Feedback:** visual / motion / text / sound (sound off by default) / haptic (where supported)
- **Loops & modes:** repeats? changes over time? different in coach mode?
- **Timing:** tokens from motion-ux-principles (e.g. duration.fast, spring.snappy)
- **Reduced motion:** the non-movement alternative (fade or instant + text)
- **Accessibility:** screen-reader announcement, focus behavior
- **Never:** blocks input longer than duration.base; hides the result
- **Acceptance criteria:** Given/When/Then lines for Vera
```

## Principles
1. **Feedback within 100 ms** of every user action, even if the API call takes longer (optimistic UI).
2. **Motion explains cause and effect** (card moves *from the shoe to the hand*); decorative motion is not a micro-interaction.
3. **Never block play.** Celebrations are skippable and the next action is available as soon as the result is readable.
4. **Information first:** the hand total and result text appear no later than the animation ends.
5. **Respect `prefers-reduced-motion`:** every spec has a reduced variant that keeps the meaning.
6. **Sound is opt-in.**

## Sourcing
For each spec, list 1–3 candidate patterns from 21st.dev or React Bits in the spec (see component-sourcing-21st-reactbits). Lumen makes the final pick.

## Quality loop
For each spec: are all 6 Saffer/extra fields filled, timing uses shared tokens, a reduced-motion variant exists, and acceptance criteria are testable? If any is missing, fix and re-check.

Handoff: Lumen (visual motion), Nova (implementation), Vera (motion-and-interaction QA).
