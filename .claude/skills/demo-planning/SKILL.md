---
name: demo-planning
description: Plans the Blackjack21 POC demo - script, seeded data, timing, success moments and fallback plan - in docs/product/demo.md. Use when Morgan (product-owner) prepares to show the POC to Dr. Lee or others, when a milestone is near, or when Dr. Lee asks what will be shown.
---

# Demo planning

## Demo script template: docs/product/demo.md

```markdown
# Demo: <milestone>  (target length 5-7 minutes)
**Audience:** <who> · **URL:** <Deploy Preview or production> · **Presenter:** Dr. Lee

| Step | Time | Action | What the audience should notice | Story |
|---|---|---|---|---|
| 1 | 0:00 | Open Play, place bet, play a hand | Glass table, card deal micro-interaction | PLAY-01 |
| … |

## Pre-set data
- Seeds and settings that give a clear result (agree with Vance)
## Fallbacks
- API down → LocalShoe notice still looks intentional
- Slow device → smaller hand count preset
## Pre-demo checklist
```

## Proposed POC demo flow (proposal pending Dr. Lee approval)

1. **Hook (30 s):** "Does card counting actually work? Let's find out."
2. **Play (2 min):** a hand with the coach on; a split or double; Hi-Lo count updating.
3. **Lab (3 min):** Basic Strategy vs Hi-Lo with a 1–8 spread, same seed, 100k+ hands; results reveal with EV and confidence intervals; bankroll curves.
4. **Insight (1 min):** what the numbers mean in plain language (Vance-approved wording).
5. **Close (30 s):** what's next (backlog "Later").

## Pre-demo checklist

```
- [ ] Vera's latest QA report is PASS on the demo URL
- [ ] Seeds/settings pre-tested; results screenshot saved as backup
- [ ] Works on the presenting device and screen size; reduced motion off
- [ ] Disclaimer visible ("educational simulator, no real money")
- [ ] Dry run completed within target time
```

Handoff: script → Ace (coordinate prep) and Dr. Lee (approval).
