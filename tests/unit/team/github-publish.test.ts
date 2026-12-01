// @vitest-environment node
import { describe, expect, it, vi } from 'vitest'
import { createGitHubClient, GitHubError } from '../../../netlify/functions/_lib/github.ts'

const TOKEN = 'github_pat_TESTTOKEN123456'
const REPO = 'fenago/blackjack21'

function fetchStub(routes: Record<string, { status: number; body?: unknown }>) {
  return vi.fn(async (url: string | URL | Request, init?: RequestInit) => {
    const key = `${init?.method ?? 'GET'} ${String(url).replace(`https://api.github.com/repos/${REPO}`, '')}`
    const hit = routes[key]
    if (!hit) return new Response(JSON.stringify({ message: `no stub for ${key}` }), { status: 500 })
    return new Response(hit.body === undefined ? null : JSON.stringify(hit.body), { status: hit.status })
  }) as unknown as typeof fetch & ReturnType<typeof vi.fn>
}

describe('mergeToMain (Publish)', () => {
  it('merges an agent branch into main and returns the merge SHA', async () => {
    const f = fetchStub({ 'POST /merges': { status: 201, body: { sha: 'abc123' } } })
    const gh = createGitHubClient(TOKEN, REPO, f)
    await expect(gh.mergeToMain('agent/20261201-0905-ui-designer')).resolves.toEqual({ sha: 'abc123' })

    const [, init] = (f as unknown as { mock: { calls: [string, RequestInit][] } }).mock.calls[0]
    expect(JSON.parse(String(init.body))).toMatchObject({ base: 'main', head: 'agent/20261201-0905-ui-designer' })
    expect((init.headers as Record<string, string>).Authorization).toBe(`Bearer ${TOKEN}`)
  })

  it('treats "nothing to merge" (204) as success with main\'s SHA', async () => {
    const f = fetchStub({
      'POST /merges': { status: 204 },
      'GET /git/ref/heads/main': { status: 200, body: { object: { sha: 'main999' } } },
    })
    await expect(createGitHubClient(TOKEN, REPO, f).mergeToMain('agent/x-1')).resolves.toEqual({ sha: 'main999' })
  })

  it('returns a clear 409 on a merge conflict', async () => {
    const f = fetchStub({ 'POST /merges': { status: 409, body: { message: 'Merge conflict' } } })
    const err = await createGitHubClient(TOKEN, REPO, f).mergeToMain('agent/x-1').catch((e: unknown) => e)
    expect(err).toBeInstanceOf(GitHubError)
    expect((err as GitHubError).status).toBe(409)
    expect((err as GitHubError).message).toMatch(/conflict/i)
  })

  it('maps a missing branch to 404 and a bad token to 502 without leaking the token', async () => {
    const missing = await createGitHubClient(TOKEN, REPO, fetchStub({ 'POST /merges': { status: 404, body: { message: 'Head does not exist' } } }))
      .mergeToMain('agent/x-1')
      .then(() => undefined, (e: unknown) => e as GitHubError)
    expect(missing?.status).toBe(404)

    const bad = await createGitHubClient(TOKEN, REPO, fetchStub({ 'POST /merges': { status: 401, body: { message: 'Bad credentials' } } }))
      .mergeToMain('agent/x-1')
      .then(() => undefined, (e: unknown) => e as GitHubError)
    expect(bad?.status).toBe(502)
    expect(bad?.message).not.toContain(TOKEN)
  })

  it('refuses to publish anything that is not an agent/* branch', async () => {
    const f = fetchStub({})
    await expect(createGitHubClient(TOKEN, REPO, f).mergeToMain('main')).rejects.toMatchObject({ status: 400 })
    expect(f).not.toHaveBeenCalled()
  })

  it('reports a network failure as 502', async () => {
    const f = vi.fn(async () => {
      throw new TypeError('fetch failed')
    }) as unknown as typeof fetch
    await expect(createGitHubClient(TOKEN, REPO, f).mergeToMain('agent/x-1')).rejects.toMatchObject({ status: 502 })
  })
})

describe('listAgentBranches', () => {
  it('lists agent/* branches newest first with compare info and preview URLs', async () => {
    const f = fetchStub({
      'GET /git/matching-refs/heads/agent/': {
        status: 200,
        body: [
          { ref: 'refs/heads/agent/20261201-0900-ui-designer', object: { sha: 's1' } },
          { ref: 'refs/heads/agent/20261201-1000-orchestrator', object: { sha: 's2' } },
        ],
      },
      'GET /compare/main...agent/20261201-0900-ui-designer': { status: 200, body: { ahead_by: 2, behind_by: 0 } },
      'GET /compare/main...agent/20261201-1000-orchestrator': { status: 200, body: { ahead_by: 5, behind_by: 1 } },
    })
    const branches = await createGitHubClient(TOKEN, REPO, f).listAgentBranches('blackjack21')
    expect(branches.map((b) => b.name)).toEqual(['agent/20261201-1000-orchestrator', 'agent/20261201-0900-ui-designer'])
    expect(branches[0]).toEqual({
      name: 'agent/20261201-1000-orchestrator',
      sha: 's2',
      aheadBy: 5,
      behindBy: 1,
      compareUrl: 'https://github.com/fenago/blackjack21/compare/main...agent/20261201-1000-orchestrator',
      previewUrl: 'https://agent-20261201-1000-orchestrator--blackjack21.netlify.app',
    })
  })
})
