---
name: decision-records
description: Writes short Architecture Decision Records (ADRs) in docs/architecture/adr/ using a fixed template, numbering and status lifecycle, and lists the initial ADRs Blackjack21 needs. Use when a technical choice is made or changed - stack, interfaces, hosting, storage, libraries, component sources - or when someone asks why something was built a certain way.
---

# Decision Records (Kai)

One decision per file: `docs/architecture/adr/NNNN-kebab-title.md` (0001, 0002, ...). Never edit an accepted ADR's decision; supersede it with a new one.

## Template
```markdown
# NNNN. Title

- Status: proposed | accepted | superseded by NNNN
- Date: YYYY-MM-DD
- Deciders: Kai (+ others), approved by Dr. Lee if it affects scope, cost or style

## Context
What forces are at play (2-5 sentences).

## Decision
What we will do (1-3 sentences, active voice).

## Consequences
- Good: ...
- Bad / trade-offs: ...
- Follow-ups: ...
```

## Initial ADRs to write
| # | Title | Decision in brief |
|---|---|---|
| 0001 | Frontend stack | React + TypeScript + Vite, Tailwind + shadcn/ui, Motion, Vitest + Playwright |
| 0002 | ShoeProvider split | One interface; ApiShoe for Play, seeded LocalShoe for Lab and tests |
| 0003 | Simulations in a Web Worker | All batch sims off the main thread; strategies passed by id |
| 0004 | Netlify-only hosting | Static build, optional Functions/Blobs, no other services |
| 0005 | Component sourcing | 21st.dev and React Bits copied into src/components, license-checked, tracked in component-manifest.md |
| 0006 | Resilience | API failures fall back to LocalShoe |

## Workflow
```
- [ ] Draft with status "proposed"
- [ ] Ask affected agents for objections (via Ace)
- [ ] Resolve; set "accepted"; link from docs/architecture/overview.md
```

Handoff: accepted ADRs -> Ace (summary for Dr. Lee when scope/cost/style is affected).
