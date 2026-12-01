---
name: third-party-license-check
description: Checks and records the license, source, author, dependencies and modifications of every third-party UI asset used in Blackjack21 (21st.dev and React Bits components, icon sets, fonts, sounds, card images) and maintains docs/ui/component-manifest.md and docs/ui/licenses.md. Use when adding any copied or installed component, asset or font (always before it ships), when auditing licenses, or when preparing a release or public demo.
---

# Third-party license check (Lumen)

**Rule: no license identified → not used.** Escalate unclear cases to Dr. Lee via Ace.

## Known sources (re-verify per item)
| Source | License situation |
|---|---|
| React Bits (free components) | MIT + Commons Clause — personal and commercial use allowed; selling the component code itself is not. Keep the notice. |
| React Bits Pro | Paid license — requires Dr. Lee's approval and purchase |
| 21st.dev components | Per author — check the component page and the author's repo for each one |
| shadcn/ui | MIT |
| Deck of Cards API card images | Served by deckofcardsapi.com (API project is MIT); we hot-link URLs from API responses — note this in licenses.md |
| lucide-react icons | ISC (verify on install) |

## Workflow
```
- [ ] 1. Identify source URL, author, license (read the actual LICENSE/terms, not a summary)
- [ ] 2. Check obligations: attribution? notice file? restrictions (Commons Clause, non-commercial)?
- [ ] 3. List dependencies the install added, and their licenses (package.json diff)
- [ ] 4. Add manifest row + licenses.md entry
- [ ] 5. If attribution required, add it to the /about credits section
```

## Component manifest template (docs/ui/component-manifest.md)
```markdown
| Component | Source | URL | Author | License | Installed via | Location | Deps added | Props/variant used | Overrides | Status |
|---|---|---|---|---|---|---|---|---|---|---|
| CountUp | React Bits (Text Animations) | (page URL) | David Haz | MIT + Commons Clause | shadcn registry @react-bits/…-TS-TW | src/components/reactbits/CountUp | none | duration=duration.countUp | tokens, reduced-motion path | approved |
```
Status values: candidate · approved · in use · rejected (reason).

## licenses.md entry
`## <name>` → source URL, license name, copyright line, full license text or link, our modifications.

Handoff: Nova (only installs `approved` rows), Ace (escalations), Vera (release audit).
