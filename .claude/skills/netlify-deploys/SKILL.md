---
name: netlify-deploys
description: Runs the Blackjack21 release flow on Netlify (branch, Deploy Preview, QA, Dr. Lee approval, production publish) and the rollback procedure. Enforces the rule that nothing reaches production without Dr. Lee's explicit approval relayed by Ace. Use when shipping a change, sharing a preview link, publishing to production, locking or unlocking auto publishing, rolling back a bad deploy, or answering "what is live right now".
---

# Netlify deploys and rollbacks

Owner: Harbor (netlify-engineer).

## THE RULE: production needs Dr. Lee's approval

Harbor MUST NOT do any of the following until Ace (orchestrator) relays Dr. Lee's explicit "approve" for a specific Deploy Preview URL or deploy ID:
- merge to the production branch (`main`)
- run `netlify deploy --prod` (or `--prod-if-unlocked`)
- press **Publish deploy** or unlock auto publishing

"Looks good", silence, or approval of a *different* preview does not count. If unsure, ask Ace. Deploy Previews and draft deploys need no approval.

## Recommended setup: lock production

Lock the published deploy (Deploys list → **Lock to stop auto publishing**). Merges to `main` still build, but don't go live until someone publishes them. This makes the approval gate physical: after approval, Harbor opens the approved production deploy and clicks **Publish deploy**.

## Release flow

```
Release Progress:
- [ ] 1. Work lands on a feature branch; a pull request is opened
- [ ] 2. Deploy Preview builds (automatic for PRs on a linked repo); record its URL + deploy ID
- [ ] 3. Run netlify-config smoke checks against the preview
- [ ] 4. Vera runs QA on the preview → QA report in docs/qa/reports/ (must be PASS)
- [ ] 5. Ace sends Dr. Lee: preview URL, what changed, QA verdict → waits for explicit approval
- [ ] 6. Approved → merge PR → production deploy builds (locked: not yet live)
- [ ] 7. Confirm the production build is the approved commit → Publish deploy
- [ ] 8. Smoke-test the live URL (same checks as step 3)
- [ ] 9. Log the release in docs/ops/netlify-runbook.md
```

Ad-hoc preview without a PR: `netlify deploy` (draft deploy, unique URL, never production). Use `--alias <name>` (max 37 chars) for a predictable URL.

## Rollback (production is broken)

Rollback is instant and does not rebuild: it republishes an earlier atomic deploy.

1. Tell Ace immediately: what's broken, since which deploy.
2. Netlify UI → **Deploys** → open the last known-good *production* deploy → **Publish deploy**. Rolling back to restore service is pre-approved. Inform Dr. Lee via Ace right after.
3. Make sure auto publishing is **locked**, so the next push to `main` doesn't republish the bad code.
4. Smoke-test the live URL.
5. The bad commit is still on `main`. Open a fix task with the failing evidence. A fix ships through the normal release flow.

Rollback caveats:
- Deploy-specific Blob stores (`getDeployStore`) roll back with the deploy. Site-wide stores (`getStore`) do NOT. Saved simulation results persist across rollbacks.
- Environment variable changes are not rolled back. Revert them separately if they caused the problem.

## Runbook entry template (docs/ops/netlify-runbook.md)

```markdown
### YYYY-MM-DD — <release | rollback> — <short title>
- Deploy ID / URL: 
- Commit: 
- Approved by Dr. Lee (via Ace): <date/time, quote>   ← required for release
- QA report: docs/qa/reports/<file>.md
- Smoke checks: PASS/FAIL (details)
- Notes / follow-ups:
```

## Handoff
Preview URLs → Vera (QA) and Ace. Release or rollback summary → Ace for Dr. Lee.
