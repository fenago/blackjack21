---
name: persona-and-jobs-to-be-done
description: Creates lightweight, evidence-labelled personas and jobs-to-be-done statements for Blackjack21 users (for example The Curious Strategist and The Aspiring Counter) and saves them in docs/product/personas.md. Use when defining target users, writing job stories, deciding who a feature is for, or when Morgan or Juni need persona input for scope, flows or copy.
---

# Personas and jobs-to-be-done (Juni, with Morgan)

Output: `docs/product/personas.md`. Keep to 2–3 personas; a PoC does not need more.

## Starter personas (assumptions until validated, label them so)
| Persona | Who | Primary job | Success looks like |
|---|---|---|---|
| The Curious Strategist | Analytical, plays casually, has heard of basic strategy | "Show me what the *right* move is and why" | Plays with coach on, coach accuracy rises over a session |
| The Aspiring Counter | Reading about Hi-Lo, wants proof it works | "Help me *know* whether counting is worth it before I invest time" | Runs a Basic vs Hi-Lo comparison and understands the EV gap |
| The Educator (Dr. Lee) | Teaches/demonstrates probability | "Let me show a room full of people the house edge in action" | Can run a 1-minute live demo with a preset |

## Job story format
`When [situation], I want to [motivation], so I can [outcome].`
Example: "When I'm deciding whether to learn card counting, I want to simulate it against basic strategy over 100k hands, so I can see if the edge is real before I practise."

## Persona template
```markdown
## The Aspiring Counter  (status: assumption | validated)
- Context: ...
- Jobs (top 3): ...
- Pains: ...
- Gains / delight: ...
- Knowledge level: rules ✓, basic strategy ~, counting ✗
- Device: phone in evenings, laptop for the Lab
- Design implications: ...
- Evidence: (interview, analytics, Dr. Lee input) or "none yet"
```

## Rules
- Every persona lists **design implications**; a persona that changes no decision is deleted.
- Mark each as `assumption` or `validated`. Dr. Lee's own statements count as evidence for the Educator persona.
- No demographics unless they change a design decision.

Handoff: Morgan (scope and stories), all designers (flows, copy tone).
