// Minimal GitHub REST helper (fetch + GITHUB_TOKEN). Used for the Changes panel and Publish.
import { HttpError } from './http.ts'

const API = 'https://api.github.com'
const TIMEOUT_MS = 15_000
export const AGENT_BRANCH_PREFIX = 'agent/'
const MAX_BRANCHES = 50

export interface BranchInfo {
  name: string
  sha: string
  aheadBy: number
  behindBy: number
  compareUrl: string
  previewUrl: string | null
}

export class GitHubError extends Error {
  readonly status: number
  constructor(status: number, message: string) {
    super(message)
    this.status = status
  }
}

type FetchFn = typeof fetch

export interface GitHubClient {
  listAgentBranches(siteName?: string): Promise<BranchInfo[]>
  mergeToMain(branch: string): Promise<{ sha: string }>
}

/** Branch names agents create: agent/<yyyymmdd-hhmm>-<slug>. Kept strict so nothing odd reaches the API. */
export function isAgentBranch(name: unknown): name is string {
  return typeof name === 'string' && /^agent\/[A-Za-z0-9._-]{1,100}$/.test(name) && !name.includes('..')
}

/** Encode a branch for a URL path, keeping "/" (GitHub accepts it in refs and compare). */
function encBranch(name: string): string {
  return name.split('/').map(encodeURIComponent).join('/')
}

/** Netlify branch-deploy subdomain: https://<branch-slug>--<site-name>.netlify.app */
export function previewUrlFor(branch: string, siteName?: string): string | null {
  if (!siteName) return null
  const slug = branch
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
  return `https://${slug}--${siteName}.netlify.app`
}

export function createGitHubClient(token: string, repo: string, fetchFn: FetchFn = fetch): GitHubClient {
  async function call(method: string, path: string, body?: unknown): Promise<{ status: number; data: unknown }> {
    let res: Response
    try {
      res = await fetchFn(`${API}/repos/${repo}${path}`, {
        method,
        headers: {
          Accept: 'application/vnd.github+json',
          Authorization: `Bearer ${token}`,
          'X-GitHub-Api-Version': '2022-11-28',
          'User-Agent': 'blackjack21-team-console',
          ...(body ? { 'Content-Type': 'application/json' } : {}),
        },
        body: body ? JSON.stringify(body) : undefined,
        signal: AbortSignal.timeout(TIMEOUT_MS),
      })
    } catch {
      throw new GitHubError(502, 'GitHub did not respond')
    }
    const text = await res.text()
    let data: unknown = null
    if (text) {
      try {
        data = JSON.parse(text)
      } catch {
        data = null
      }
    }
    return { status: res.status, data }
  }

  function fail(status: number, data: unknown, what: string): never {
    const ghMessage =
      data && typeof data === 'object' && typeof (data as { message?: unknown }).message === 'string'
        ? (data as { message: string }).message
        : ''
    if (status === 401) throw new GitHubError(502, 'GitHub rejected GITHUB_TOKEN (expired or revoked?)')
    if (status === 403) throw new GitHubError(502, `GitHub refused ${what}: the token lacks permission or hit a rate limit`)
    if (status === 404) throw new GitHubError(404, `${what}: not found on GitHub`)
    throw new GitHubError(502, `GitHub error during ${what} (HTTP ${status}${ghMessage ? `: ${ghMessage}` : ''})`)
  }

  return {
    async listAgentBranches(siteName) {
      const refs = await call('GET', `/git/matching-refs/heads/${AGENT_BRANCH_PREFIX}`)
      if (refs.status !== 200) fail(refs.status, refs.data, 'listing branches')
      const list = Array.isArray(refs.data) ? (refs.data as Array<{ ref?: string; object?: { sha?: string } }>) : []
      const branches = list
        .map((r) => ({ name: (r.ref ?? '').replace(/^refs\/heads\//, ''), sha: r.object?.sha ?? '' }))
        .filter((b) => isAgentBranch(b.name) && b.sha)
        .sort((a, b) => b.name.localeCompare(a.name)) // newest first (names start with a timestamp)
        .slice(0, MAX_BRANCHES)

      return Promise.all(
        branches.map(async (b): Promise<BranchInfo> => {
          const cmp = await call('GET', `/compare/main...${encBranch(b.name)}`)
          const d = (cmp.status === 200 ? cmp.data : {}) as { ahead_by?: number; behind_by?: number }
          return {
            name: b.name,
            sha: b.sha,
            aheadBy: typeof d.ahead_by === 'number' ? d.ahead_by : 0,
            behindBy: typeof d.behind_by === 'number' ? d.behind_by : 0,
            compareUrl: `https://github.com/${repo}/compare/main...${encBranch(b.name)}`,
            previewUrl: previewUrlFor(b.name, siteName),
          }
        }),
      )
    },

    async mergeToMain(branch) {
      if (!isAgentBranch(branch)) throw new HttpError(400, 'Only agent/* branches can be published')
      const res = await call('POST', '/merges', {
        base: 'main',
        head: branch,
        commit_message: `Publish ${branch} via Team Console`,
      })
      if (res.status === 201) {
        const sha = (res.data as { sha?: string } | null)?.sha
        if (!sha) throw new GitHubError(502, 'GitHub merged but returned no commit SHA')
        return { sha }
      }
      if (res.status === 204) {
        // Nothing to merge: main already contains the branch. Report main's current SHA.
        const main = await call('GET', '/git/ref/heads/main')
        const sha = (main.data as { object?: { sha?: string } } | null)?.object?.sha
        if (main.status !== 200 || !sha) fail(main.status, main.data, 'reading main')
        return { sha }
      }
      if (res.status === 409) {
        throw new GitHubError(
          409,
          `Merge conflict: ${branch} conflicts with main. Ask the agent to update the branch from main and resolve the conflicts, then publish again.`,
        )
      }
      if (res.status === 404) throw new GitHubError(404, `Branch ${branch} (or main) not found`)
      return fail(res.status, res.data, `merging ${branch}`)
    },
  }
}
