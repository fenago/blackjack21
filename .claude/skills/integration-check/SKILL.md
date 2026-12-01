---
name: integration-check
description: Verifies that the outputs of several Blackjack21 agents actually fit together (interfaces match, specs consumed, tests and QA pass, preview deployed) before Ace reports work as done. Use when Ace (orchestrator) is about to tell Dr. Lee something is finished, after parallel agents return, or before asking Harbor for a production deploy.
---

# Integration check

"Each agent said done" is not "done". Run this before reporting.

## Checklist

```
Integration check:
- [ ] 1. Every deliverable in the plan exists at its stated path
- [ ] 2. Code matches docs/architecture/interfaces.md (types imported, not redefined)
- [ ] 3. Engine reads strategy from data/strategy/*.json (no hard-coded charts)
- [ ] 4. UI uses tokens from docs/ui/tokens.md / Tailwind theme (no stray hex values)
- [ ] 5. Every third-party component is listed in docs/ui/component-manifest.md with a cleared license
- [ ] 6. Build passes: npm run build
- [ ] 7. Tests pass: npm test (Vitest) and Vera's E2E on the Deploy Preview
- [ ] 8. Vera's QA report exists in docs/qa/ and says PASS (or lists accepted known issues)
- [ ] 9. Deploy Preview URL works (Harbor)
- [ ] 10. docs/status.md updated; open decisions listed
```

## Quick commands

```bash
npm run build && npm test
grep -rn "#[0-9a-fA-F]\{6\}" src/ui src/components | grep -v tokens   # stray colors
grep -rln "interface Card\b\|type Card\b" src | grep -v src/engine/types   # duplicated core types
```

Adjust paths if Kai's structure differs; Kai's docs/architecture/overview.md wins.

## Loop

Check → for each failure, route a fix to the owner (agent-routing) with the exact failing item → re-run the whole checklist. Report done only when every box is ticked, or when Dr. Lee has accepted a listed known issue.

## Mismatch triage

| Symptom | Usually owned by |
|---|---|
| Type mismatch between engine and UI | Kai decides, then Dex/Nova fix |
| Wrong strategy action or EV | Vance confirms spec, Dex fixes |
| UI differs from spec | Juni (behavior) / Lumen (visual) confirm, Nova fixes |
| Preview broken but local works | Harbor |
