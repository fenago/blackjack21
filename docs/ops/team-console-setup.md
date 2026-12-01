# Team Console: setup for Dr. Lee

Owner: Harbor (netlify-engineer). Contract: `docs/architecture/team-console.md`.

The `/team` page lets you chat with Ace (who brings in the specialists) or with any single specialist. The agents can change the app: they edit code, run the tests, and push their work to a branch named `agent/...`. Netlify builds a preview of that branch. When you like it, **Publish to live site** merges the branch into `main` and Netlify redeploys the live site.

The agents run on **Claude Managed Agents**: Anthropic hosts each conversation and a private sandbox with a copy of the repo. Netlify only relays short requests, so long coding tasks are fine.

Netlify renames buttons now and then ("site" is often "project"). If a label differs, pick the nearest match.

Time needed: about 15 minutes, once.

---

## 1. Create a GitHub token (repo-only)

This lets the agents push branches, and lets the Publish button merge into `main`. It is limited to this one repo.

1. GitHub → your profile picture → **Settings** → **Developer settings** → **Personal access tokens** → **Fine-grained tokens** → **Generate new token**.
2. **Token name:** `blackjack21-team-console`. **Expiration:** 90 days is a good balance (set a reminder to renew it).
3. **Resource owner:** `fenago`.
4. **Repository access:** **Only select repositories** → `fenago/blackjack21`.
5. **Repository permissions:**
   - **Contents:** Read and write
   - **Pull requests:** Read and write
   - (Metadata: Read-only is added automatically.)
6. **Generate token** and copy it (it starts with `github_pat_`). You will paste it into Netlify in step 3. Don't save it anywhere else.

## 2. Get an Anthropic API key

1. Go to https://platform.claude.com → **Settings** → **API keys** → **Create key**.
2. Name it `blackjack21-team-console`, pick the workspace you want the cost billed to, and copy the key (it starts with `sk-ant-`).
3. Optional: if that workspace is **not** your Default workspace, also note its workspace ID (in the Console URL bar). It only makes the "watch in Console" links open the right place.

## 3. Add the environment variables in Netlify

Netlify → your project → **Site configuration** (or **Project configuration**) → **Environment variables** → **Add a variable**.

| Key | Value | Notes |
|---|---|---|
| `ANTHROPIC_API_KEY` | the `sk-ant-...` key from step 2 | Tick **Contains secret values** if offered |
| `GITHUB_TOKEN` | the `github_pat_...` token from step 1 | Tick **Contains secret values** if offered |
| `TEAM_PASSCODE` | a long passphrase you choose, e.g. four random words | Anyone with it can change the site. Use 16+ characters. |

Optional:

| Key | Default | What it does |
|---|---|---|
| `TEAM_SESSION_BUDGET_USD` | `10` | Spending cap per chat session, in US dollars |
| `GITHUB_REPO` | `fenago/blackjack21` | Only change if the repo moves |
| `ANTHROPIC_WORKSPACE_ID` | `default` | Only for the Console links (step 2.3) |
| `SITE_NAME` | set by Netlify | Only add it (your project name) if "View preview" links are missing |

For scopes, **Functions** is enough for all of them. Never put these values in a file in the repo, in a chat message to the agents, or in a variable starting with `VITE_` (those are published to the browser).

## 4. Turn on branch deploys for `agent/*` branches

Agents push branches, not pull requests, so Netlify needs **branch deploys** to build a preview for each one.

1. **Site configuration** → **Build & deploy** → **Continuous deployment** → **Branches and deploy contexts** → **Configure**.
2. **Branch deploys:** **All**. (Netlify can't match a pattern like `agent/*`, and each session makes a new branch name, so "All" is the practical choice.)
3. Keep **Deploy Previews** on ("Any pull request against your production branch").
4. **Save**.

Each `agent/...` branch then gets its own address like `https://agent-20261201-1530-ui-designer--<your-project>.netlify.app`. The Changes panel on `/team` links to it.

Recommended: keep production **locked** (Deploys → **Lock to stop auto publishing**, see `docs/ops/netlify-runbook.md` section 6). Then **Publish to live site** merges into `main`, Netlify builds it, and it goes live only when you click **Publish deploy** in Netlify. Two clicks, no surprises.

## 5. Redeploy, open /team, set up the team

1. **Deploys** → **Trigger deploy** → **Deploy site**. New environment variables only take effect after a new deploy.
2. When it's published, open `https://<your-project>.netlify.app/team`.
3. Enter your passcode.
4. Click **Set up team**. This creates the 11 agents and their sandbox on Anthropic (takes up to a minute). It is safe to click again: it only updates agents whose instructions changed, and never makes duplicates.
5. Pick **Ace** and say hello.

When Quill changes an agent's instructions (files in `.claude/agents/`), redeploy and click **Set up team** again so the hosted agents get the new version. (The status endpoint reports `setupOutdated: true` until you do.)

## 6. What it costs

- **Model tokens** at Anthropic's list price for Claude Opus 5.5, for every agent that works in the session (Ace and each specialist he brings in).
- **Session running time**, at $0.08 per hour while an agent is working.
- **Capped per session** by `TEAM_SESSION_BUDGET_USD` (default **$10**). At the cap the session pauses; nothing more is spent. Start a new session to continue, or raise the cap and redeploy for future sessions.
- Ace may start a "workflow run" (many agents working in parallel) for big, repetitive jobs. All of it counts toward the same cap.
- Netlify: the Team Console uses a few short function calls per minute while a session runs, well inside the free tier. Branch previews use build minutes like any deploy.

You can see live spend per session in the Anthropic Console (**Managed Agents** → **Sessions**); the `/team` page links there.

## If something goes wrong

| You see | Do this |
|---|---|
| Setup card lists missing variables | Add them (step 3), then redeploy (step 5.1) |
| "Wrong or missing passcode" | Re-type it; it must match `TEAM_PASSCODE` exactly |
| "Anthropic rejected ANTHROPIC_API_KEY" | Create a new key (step 2), replace the variable, redeploy |
| "GitHub rejected GITHUB_TOKEN" or repo errors in the chat | The token expired or lacks Contents: Read and write. Make a new one (step 1), replace it, redeploy |
| "Merge conflict" on Publish | Ask the agent: "Update your branch from main and resolve the conflicts." Then publish again |
| No "View preview" link | Turn on branch deploys (step 4); if still missing, add `SITE_NAME` = your project name |
| The live site broke after a Publish | Roll back in one click: `docs/ops/netlify-runbook.md` section 4. Tell Ace |

## Turning it off

- **Pause:** delete `TEAM_PASSCODE` in Netlify and redeploy. Every Team Console request is then refused (the page shows the setup card). The game is unaffected.
- **Revoke access:** delete the GitHub token on GitHub and the API key on platform.claude.com.
- Agents and sessions on Anthropic stay in the Console as a record. They cost nothing while idle.
