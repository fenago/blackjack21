// Team Console API: one Netlify Function routing every /api/team/* request.
// Contract: docs/architecture/team-console.md. Owner: Harbor (netlify-engineer).
// Setup for Dr. Lee: docs/ops/team-console-setup.md.
//
// Secrets (ANTHROPIC_API_KEY, GITHUB_TOKEN, TEAM_PASSCODE) come from Netlify environment
// variables and never leave this function. Rollback: remove this file (or the env vars)
// and redeploy; /api/team/* then falls through to the SPA and the /team page shows its
// "not configured" state.
import type { Config, Context } from '@netlify/functions'
import { getDefinitions } from './_lib/agents.ts'
import { createManagedAgentsApi } from './_lib/anthropic.ts'
import { readEnv, repoOf } from './_lib/config.ts'
import { createGitHubClient } from './_lib/github.ts'
import { handleTeamRequest, type Deps } from './_lib/handlers.ts'
import { createBlobStore } from './_lib/store.ts'

export default async (req: Request, _context: Context): Promise<Response> => {
  const env = readEnv()
  const deps: Deps = {
    env,
    defs: getDefinitions(),
    store: createBlobStore,
    api: () => createManagedAgentsApi(env.ANTHROPIC_API_KEY ?? '', { timeoutMs: 25_000 }),
    github: () => createGitHubClient(env.GITHUB_TOKEN ?? '', repoOf(env)),
    now: () => new Date(),
    log: (message) => console.log(`[team-api] ${message}`),
  }
  return handleTeamRequest(req, deps)
}

// A path makes the function win over static files and the SPA fallback in netlify.toml.
export const config: Config = {
  path: ['/api/team', '/api/team/*'],
}
