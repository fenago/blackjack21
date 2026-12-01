---
name: component-sourcing-21st-reactbits
description: Searches 21st.dev and React Bits for interaction patterns and components that match a Blackjack21 UX spec (micro-interactions, toasts, sheets, progress, counters, card effects, backgrounds) and produces a short list with rationale for Lumen in docs/ux/component-shortlist.md. Use when a flow or micro-interaction needs a ready-made pattern, when asked to find components on 21st.dev or reactbits.dev, or before Lumen picks components.
---

# Component sourcing from 21st.dev and React Bits (Juni → Lumen)

Juni proposes **behavior-fit candidates**; Lumen decides the final pick, theming and license (21st-dev-sourcing, reactbits-sourcing, third-party-license-check).

## Sources (verify details on the site at use time)
- **21st.dev** — large marketplace of community React + Tailwind CSS + shadcn/ui components, templates and themes. Each component page shows a live preview and an install command (shadcn CLI pointing at a `https://21st.dev/r/...` registry URL). Components are by many different authors, so quality and license vary per component. The free tier limits copying.
- **React Bits (reactbits.dev)** — free animated React components in five categories: Text Animations, Animations, Components, Micro, Backgrounds. Each comes in JS or TS with CSS or Tailwind. React Bits Pro is a paid upgrade — do not propose Pro items without Dr. Lee's approval.

## Workflow
```
- [ ] 1. Start from a spec in docs/ux/micro-interactions.md or a flow
- [ ] 2. Write 2–4 search terms (behavior words: "counter", "number ticker", "toast", "flip card", "progress", "stack")
- [ ] 3. Search both sources (use Firecrawl scrape/search on 21st.dev and reactbits.dev; read live demos)
- [ ] 4. Score each candidate (table below); keep top 1–3 per spec
- [ ] 5. Write the shortlist entry; flag anything heavy (WebGL/three.js) or with unclear license
```

## Scoring (1–3 each; keep ≥ 10/15)
| Criterion | Question |
|---|---|
| Behavior fit | Does it do what the spec's trigger/rules/feedback describe? |
| Restraint | Can it be toned down to fit "calm glass" (no gimmicks)? |
| Accessibility | Keyboard/focus support? Works with reduced motion? |
| Weight | Few dependencies; no heavy WebGL unless it's a background we lazy-load |
| Stack fit | React + Tailwind (React Bits: pick the TS-TW variant) |

## Shortlist entry template
```markdown
### For MI-09 Results reveal
| Candidate | Source | URL | Why | Concerns | Score |
|---|---|---|---|---|---|
| Count-up number | React Bits (Text Animations) | (component page URL) | Matches count-up rule | Check reduced-motion prop | 13 |
```
Only record URLs you actually opened. Never invent component names.

Handoff: Lumen (final selection + manifest), Nova (install later).
