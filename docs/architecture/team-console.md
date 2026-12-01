# Team Console: talk to the agent team from the web app

Status: building (Ace). Owners: Harbor (Netlify Functions + Managed Agents wiring), Nova (the /team page), Quill (agent prompts), Vera (QA).

## Goal
Dr. Lee opens `/team`, chooses **Ace** (who delegates to the specialists) or any single specialist, and chats. Agents can change the app: they edit code, run the tests, commit to a branch and push. Netlify builds a Deploy Preview. Dr. Lee clicks **Publish** to merge the branch into `main`, and Netlify redeploys production.

## Architecture
```
Browser /team  ──fetch──▶  Netlify Functions /api/team/*  ──SDK──▶  Claude Managed Agents (beta)
   (React)        passcode    (secrets live here only)                 agent loop + per-session sandbox
                                                    │                      repo mounted via github_repository
                                                    └──GitHub REST──▶  merge branch → main (Publish)
```
- Agents run on **Claude Managed Agents**: Anthropic hosts the agent loop and a per-session container. That's needed because coding tasks outlast Netlify's function time limit. Reference docs: `knowledge/_shared/managed-agents/`.
- Every Netlify Function call is short (create session, send message, list events). The browser **polls** events about every 1.5 s while a session is running. No long-lived streams pass through Netlify.
- The repo is attached as a `github_repository` resource with `authorization_token = GITHUB_TOKEN`. Anthropic's git proxy injects the token, so the sandbox never sees it. Skills in `.claude/skills` load automatically from the mounted repo.

## Secrets (Netlify environment variables, never in the repo or the browser)
| Variable | Purpose |
|---|---|
| `ANTHROPIC_API_KEY` | Claude API key (platform.claude.com) |
| `GITHUB_TOKEN` | Fine-grained token, repo `fenago/blackjack21` only, Contents R/W + Pull requests R/W |
| `TEAM_PASSCODE` | Shared passcode the page sends as header `x-team-passcode` |
| `GITHUB_REPO` (optional) | Defaults to `fenago/blackjack21` |
| `TEAM_SESSION_BUDGET_USD` (optional) | Per-session spend cap, default `10` |

## Agents on Managed Agents
- One Managed Agent per `.claude/agents/<slug>.md`. The **system prompt** is that file's body plus the "Remote workspace rules" below. Model `claude-opus-5-5`. Tool set: `agent_toolset_20260401` with permission policy `auto`; web tools off by default.
- **Ace (orchestrator)** gets `multiagent: {type: "multiagent_20261001", subagents: {type: "enabled", predefined_agents: [the 10 specialist IDs, {type: "self"}], inline_agents: {type: "disabled"}}, workflows: {type: "enabled"}}`. Each roster agent's `name` is its persona (e.g. "Vance") and its `description` is its role description, so Ace can pick the right one.
- One **environment**: cloud, limited networking, package managers allowed (so `npm ci` works).
- `POST /api/team/setup` creates or updates the environment and all 11 agents **idempotently**, then stores their IDs in a Netlify Blobs store named `team` under key `ids.json`. Specialists are created first, then Ace with the roster.

### Remote workspace rules (appended to every agent's system prompt)
- The repo is at `/workspace/blackjack21`. Run `npm ci` once before building or testing.
- Never push to `main`. Work on the session branch named in the first message (`agent/<yyyymmdd-hhmm>-<slug>`): create it if missing, commit with clear messages, and `git push -u origin <branch>`.
- Before pushing, run `npm run typecheck`, `npm test` and `npm run build`. Report failures honestly.
- When done, reply with: what changed, the branch name, and how Dr. Lee can see it (a Deploy Preview appears on Netlify for the branch).
- Educational use only; no real-money gambling advice.

## HTTP API (all JSON; every request needs header `x-team-passcode`; 401 if it's wrong or missing)
| Method + path | Body / query | Response |
|---|---|---|
| `GET /api/team/status` | none | `{configured: boolean, missing: string[], agents: AgentInfo[], setupDone: boolean}` |
| `POST /api/team/setup` | none | `{ok: true, agents: AgentInfo[]}` |
| `POST /api/team/sessions` | `{agent: slug}` | `{sessionId, agent: slug, branch, consoleUrl}` |
| `POST /api/team/sessions/:id/messages` | `{text}` | `{ok: true}` |
| `GET /api/team/sessions/:id/events` | `?after=<eventId>` | `{status: 'running'|'idle'|'requires_action'|'terminated'|'budget_reached', events: TeamEvent[]}` |
| `POST /api/team/sessions/:id/confirm` | `{toolUseId, decision: 'allow'|'deny'}` | `{ok: true}` |
| `POST /api/team/sessions/:id/interrupt` | none | `{ok: true}` |
| `GET /api/team/branches` | none | `{branches: {name, sha, aheadBy, compareUrl, previewUrl}[]}` (branches starting `agent/`) |
| `POST /api/team/publish` | `{branch}` | `{ok: true, sha}` (merges the branch into main via the GitHub merges API) |

```ts
type AgentInfo = { slug: string; persona: string; title: string; color: string; agentId?: string }
type TeamEvent = {
  id: string; createdAt: string
  kind: 'user' | 'agent_text' | 'tool' | 'tool_result' | 'thread' | 'status' | 'confirm_request' | 'error'
  agent?: string        // persona name of the speaking thread, e.g. 'Ace', 'Nova'
  text?: string         // markdown text for user/agent_text; one-line summary for tool/thread/status
  detail?: string       // optional longer detail (tool input or output excerpt, ≤ 2 KB)
  toolUseId?: string    // for confirm_request
}
```
`previewUrl` follows Netlify's branch-deploy pattern: `https://<branch-slug>--<site-name>.netlify.app`, with the site name taken from Netlify's `SITE_NAME` env var. It only exists if branch deploys are enabled (see docs/ops/netlify-runbook.md).

## The /team page (Nova)
- Passcode gate (stored in sessionStorage), then: agent picker (Ace first, then the 10 specialists with persona name, role and color), chat transcript, and composer.
- Live activity: tool events appear as compact rows ("Nova · edited src/components/play/PlayingCard.tsx"). Subagent threads are labelled with the persona name.
- `confirm_request` shows **Allow / Deny** buttons. A Stop button sends an interrupt.
- A "Changes" panel lists `agent/*` branches with **View preview**, **View diff** and **Publish to live site**; Publish asks for confirmation first.
- A setup card appears when `configured` is false (lists the missing env vars) or `setupDone` is false (a "Set up team" button).
- The glass UI, accessibility and reduced-motion rules apply as on every other screen.
