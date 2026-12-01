---
name: customer-journey-mapping
description: Maps the end-to-end Blackjack21 customer journey (discover, first hand, learn strategy, run the Strategy Lab, compare, return) with goals, actions, touchpoints, emotions, pain points and opportunities per stage, and writes docs/ux/journey-map.md. Use when planning the experience, prioritizing UX work, asked about the customer journey, customer experience, emotional high or low points, drop-off risks, or "aha" moments.
---

# Customer journey mapping (Juni)

Output: `docs/ux/journey-map.md`. Inputs: personas in `docs/product/` (see persona-and-jobs-to-be-done), the PoC brief from Morgan.

## Stages for Blackjack21 (start here, refine with evidence)
| # | Stage | Customer goal | Key screen | Target emotion |
|---|---|---|---|---|
| 1 | Discover | "What is this? Is it for me?" | Landing / Play first load | Curiosity |
| 2 | First hand | Play one hand with zero setup | Play | Confidence, fun |
| 3 | Learn strategy | Understand why a move is right | Play + coach | "I get it" |
| 4 | Run the Lab | Test a technique at scale | Strategy Lab | Anticipation, trust |
| 5 | Compare | See which technique wins and by how much | Lab results | "Aha" |
| 6 | Return | Try a new idea or rule set | Lab (saved config) | Ownership |

## Method
```
Journey progress:
- [ ] 1. Confirm personas and their top job-to-be-done
- [ ] 2. For each stage fill: goal, actions, touchpoints, thoughts, emotion (-2..+2), pain points, opportunities
- [ ] 3. Plot the emotion curve; mark the lowest point and the "aha" moment
- [ ] 4. Turn each pain point into an opportunity with an owner (Juni / Lumen / Nova / Dex)
- [ ] 5. Link every opportunity to a flow in docs/ux/flows/ or a micro-interaction
- [ ] 6. Review with Morgan for scope; send must-haves to the backlog
```

## Template (one block per stage)
```markdown
### Stage 2 — First hand
- **Goal:** Play one hand within 10 seconds of arriving
- **Actions:** see table → tap Deal → Hit/Stand → see result
- **Touchpoints:** Play screen, action bar, result banner
- **Thinking:** "Which button? Did I win?"
- **Emotion:** +1 (fun) / risk -1 if the deal is slow (API latency)
- **Pain points:** API round-trip delay; unclear soft totals (A+6)
- **Opportunities:** optimistic deal animation masks latency (Nova); show "Soft 17" label (Juni → Lumen)
- **Metric:** time-to-first-hand < 10 s
```

## Known risk points to check every time
- **Latency** of Deck of Cards API calls during the deal (journey dip in stage 2).
- **Statistics overload** in stage 5: lead with a plain-language verdict (see data-storytelling-ux).
- **Empty Lab** in stage 4: give a one-click preset ("Basic Strategy vs Hi-Lo, 6 decks, 100k hands").
- **No real money**: the educational disclaimer must not feel like a wall.

## Quality check
Each stage has a metric, at least one pain point, and every opportunity has an owner. If not, fix and re-check.

Handoff: Morgan (priorities), Lumen (visual moments), Vera (journey metrics as acceptance checks).
