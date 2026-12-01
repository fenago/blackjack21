---
name: persona-definition
description: Defines Blackjack21 user personas and their jobs-to-be-done (goals, knowledge level, frustrations, success moments) in docs/product/personas.md, jointly with Juni (UX). Use when Morgan (product-owner) starts discovery, writes stories, or when the team disagrees about who a feature is for.
---

# Persona definition

Personas are short and decision-useful. Each one must change at least one design or scope decision; otherwise drop it. Co-own with Juni: Morgan owns goals/scope, Juni owns behavior and journey details (persona-and-jobs-to-be-done).

## Template (docs/product/personas.md)

```markdown
## <Name>: "<tagline>"
- **Who:** <one line>
- **Blackjack knowledge:** novice | knows basic strategy | counts cards
- **Job to be done:** When <situation>, I want to <motivation>, so I can <outcome>.
- **Goals:** …
- **Frustrations today:** …
- **Success moment in Blackjack21:** …
- **Design implications:** <what we build or avoid because of this persona>
```

## Starter personas (proposal pending Dr. Lee approval)

1. **The Curious Strategist** (primary, modeled on Dr. Lee): knows the game, wants evidence. Job: "When I hear a technique works, I want to test it on many hands, so I can know whether it really changes my edge." Implication: the Lab with seeds, CIs and side-by-side comparison is the core.
2. **The Aspiring Counter:** learning Hi-Lo. Job: "When I practice counting, I want instant feedback on my count and decisions, so I can get accurate." Implication: count display toggle, coach mode, deviations later.
3. **The Casual Learner:** knows little. Job: "When I play, I want to be told the right move and why, so I stop guessing." Implication: plain-language coach hints, onboarding, no jargon by default.

Handoff: personas → Juni (journeys), stories (user-stories).
