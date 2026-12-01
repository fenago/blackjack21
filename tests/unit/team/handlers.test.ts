// @vitest-environment node
import Anthropic from '@anthropic-ai/sdk'
import { describe, expect, it, vi } from 'vitest'
import { getDefinitions } from '../../../netlify/functions/_lib/agents.ts'
import { GitHubError, type GitHubClient } from '../../../netlify/functions/_lib/github.ts'
import { handleTeamRequest, type Deps } from '../../../netlify/functions/_lib/handlers.ts'
import { runSetup } from '../../../netlify/functions/_lib/setup.ts'
import { iter, memoryStore, mockApi } from './server-mocks.ts'

const ENV = {
  ANTHROPIC_API_KEY: 'sk-ant-test-key-123456',
  GITHUB_TOKEN: 'github_pat_test_token_123456',
  TEAM_PASSCODE: 'blue-whale-42',
}
const NOW = new Date('2026-12-01T15:30:00Z')

async function setupDeps(over: Partial<Deps> = {}, opts: { setup?: boolean } = { setup: true }) {
  const m = mockApi()
  const store = memoryStore()
  if (opts.setup) await runSetup(m.asApi, store, getDefinitions(), () => NOW)
  const github: GitHubClient = {
    listAgentBranches: vi.fn(async () => []),
    mergeToMain: vi.fn(async () => ({ sha: 'merged1' })),
  }
  const deps: Deps = {
    env: { ...ENV },
    defs: getDefinitions(),
    store: () => store,
    api: () => m.asApi,
    github: () => github,
    now: () => NOW,
    log: vi.fn(),
    ...over,
  }
  return { deps, m, store, github }
}

function req(method: string, path: string, body?: unknown, passcode: string | null = ENV.TEAM_PASSCODE) {
  const headers: Record<string, string> = { 'content-type': 'application/json' }
  if (passcode !== null) headers['x-team-passcode'] = passcode
  return new Request(`https://example.netlify.app${path}`, {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
  })
}

function apiError400(message: string) {
  // Same shape the SDK builds from a real API error body.
  return new Anthropic.BadRequestError(400, { type: 'error', error: { type: 'invalid_request_error', message } }, undefined, new Headers())
}

async function body(res: Response) {
  return (await res.json()) as Record<string, unknown>
}

describe('auth and routing', () => {
  it('401 on a wrong or missing passcode', async () => {
    const { deps } = await setupDeps()
    expect((await handleTeamRequest(req('GET', '/api/team/status', undefined, 'nope'), deps)).status).toBe(401)
    expect((await handleTeamRequest(req('GET', '/api/team/branches', undefined, null), deps)).status).toBe(401)
  })

  it('404 JSON for unknown paths and 405 for wrong methods', async () => {
    const { deps } = await setupDeps()
    const nf = await handleTeamRequest(req('GET', '/api/team/nope'), deps)
    expect(nf.status).toBe(404)
    expect(await body(nf)).toEqual({ error: 'Not found' })
    const na = await handleTeamRequest(req('GET', '/api/team/setup'), deps)
    expect(na.status).toBe(405)
  })

  it('status works without a passcode only while TEAM_PASSCODE is unset, and lists what is missing', async () => {
    const { deps } = await setupDeps({ env: { ANTHROPIC_API_KEY: 'sk-ant-x123456' } }, { setup: false })
    const res = await handleTeamRequest(req('GET', '/api/team/status', undefined, null), deps)
    expect(res.status).toBe(200)
    const b = await body(res)
    expect(b).toMatchObject({ configured: false, missing: ['GITHUB_TOKEN', 'TEAM_PASSCODE'], setupDone: false })
    expect(JSON.stringify(b)).not.toContain('sk-ant-x123456')
    // Everything else is closed.
    expect((await handleTeamRequest(req('POST', '/api/team/setup', undefined, null), deps)).status).toBe(503)
  })

  it('responses are never cached', async () => {
    const { deps } = await setupDeps()
    const res = await handleTeamRequest(req('GET', '/api/team/status'), deps)
    expect(res.headers.get('cache-control')).toBe('no-store')
  })
})

describe('status and setup', () => {
  it('reports setupDone and the 11 agents, Ace first', async () => {
    const { deps } = await setupDeps()
    const b = await body(await handleTeamRequest(req('GET', '/api/team/status'), deps))
    expect(b.configured).toBe(true)
    expect(b.setupDone).toBe(true)
    const agents = b.agents as Array<{ slug: string; persona: string; agentId?: string }>
    expect(agents).toHaveLength(11)
    expect(agents[0]).toMatchObject({ slug: 'orchestrator', persona: 'Ace' })
    expect(agents.every((a) => a.agentId)).toBe(true)
  })

  it('POST /setup returns ok with agents', async () => {
    const { deps } = await setupDeps({}, { setup: false })
    const res = await handleTeamRequest(req('POST', '/api/team/setup'), deps)
    expect(res.status).toBe(200)
    const b = await body(res)
    expect(b.ok).toBe(true)
    expect((b.agents as unknown[]).length).toBe(11)
  })
})

describe('sessions', () => {
  it('409 before setup', async () => {
    const { deps } = await setupDeps({}, { setup: false })
    const res = await handleTeamRequest(req('POST', '/api/team/sessions', { agent: 'orchestrator' }), deps)
    expect(res.status).toBe(409)
    expect(await body(res)).toMatchObject({ needsSetup: true })
  })

  it('400 for an unknown agent', async () => {
    const { deps } = await setupDeps()
    expect((await handleTeamRequest(req('POST', '/api/team/sessions', { agent: 'hacker' }), deps)).status).toBe(400)
  })

  it('creates a session with the repo resource, budget and branch, without leaking the token', async () => {
    const { deps, m, store } = await setupDeps({ env: { ...ENV, TEAM_SESSION_BUDGET_USD: '7.5' } })
    const res = await handleTeamRequest(req('POST', '/api/team/sessions', { agent: 'frontend-developer' }), deps)
    expect(res.status).toBe(200)
    const b = await body(res)
    expect(b).toEqual({
      sessionId: 'sesn_test1',
      agent: 'frontend-developer',
      branch: 'agent/20261201-1530-frontend-developer',
      consoleUrl: 'https://platform.claude.com/workspaces/default/sessions/sesn_test1',
    })
    expect(JSON.stringify(b)).not.toContain(ENV.GITHUB_TOKEN)

    const ids = (await store.getJSON<{ environmentId: string; agents: Record<string, { id: string }> }>('ids.json'))!
    const params = m.api.sessions.create.mock.calls[0][0] as Record<string, unknown>
    expect(params).toMatchObject({
      agent: ids.agents['frontend-developer'].id,
      environment_id: ids.environmentId,
      resources: [
        {
          type: 'github_repository',
          url: 'https://github.com/fenago/blackjack21',
          authorization_token: ENV.GITHUB_TOKEN,
          mount_path: '/workspace/blackjack21',
          checkout: { type: 'branch', name: 'main' },
        },
      ],
      budget: { type: 'limit', max_list_cost: { amount: '750', currency: 'USD' } },
      metadata: { app: 'blackjack21-team', slug: 'frontend-developer', branch: 'agent/20261201-1530-frontend-developer' },
    })
  })
})

describe('messages', () => {
  it('first message carries the branch as a system.message right after the user.message', async () => {
    const { deps, m } = await setupDeps()
    const res = await handleTeamRequest(req('POST', '/api/team/sessions/sesn_test1/messages', { text: 'Make the cards bigger' }), deps)
    expect(res.status).toBe(200)
    const sent = m.api.sessions.events.send.mock.calls[0][1] as { events: Array<{ type: string; content: Array<{ text: string }> }> }
    expect(sent.events.map((e) => e.type)).toEqual(['user.message', 'system.message'])
    expect(sent.events[0].content[0].text).toBe('Make the cards bigger')
    expect(sent.events[1].content[0].text).toContain('agent/20261201-1530-orchestrator')
  })

  it('falls back to a bracketed note when system.message is refused', async () => {
    const { deps, m } = await setupDeps()
    m.api.sessions.events.send.mockRejectedValueOnce(
      apiError400('model_does_not_support_mid_conversation_system: system.message is not supported'),
    )
    const res = await handleTeamRequest(req('POST', '/api/team/sessions/sesn_test1/messages', { text: 'Hi' }), deps)
    expect(res.status).toBe(200)
    const retry = m.api.sessions.events.send.mock.calls[1][1] as { events: Array<{ type: string; content: Array<{ text: string }> }> }
    expect(retry.events).toHaveLength(1)
    expect(retry.events[0].content[0].text).toMatch(/^\[Team Console note: .*agent\/20261201-1530-orchestrator/)
    expect(retry.events[0].content[0].text.endsWith('Hi')).toBe(true)
  })

  it('later messages are sent plain', async () => {
    const { deps, m } = await setupDeps()
    m.api.sessions.events.list.mockImplementation(() => iter([{ id: 'u1', type: 'user.message' }]))
    await handleTeamRequest(req('POST', '/api/team/sessions/sesn_test1/messages', { text: 'Next' }), deps)
    const sent = m.api.sessions.events.send.mock.calls[0][1] as { events: Array<{ type: string }> }
    expect(sent.events.map((e) => e.type)).toEqual(['user.message'])
  })

  it('400 on empty text; 404 for sessions this console did not create', async () => {
    const { deps, m } = await setupDeps()
    expect((await handleTeamRequest(req('POST', '/api/team/sessions/sesn_test1/messages', { text: '  ' }), deps)).status).toBe(400)
    m.api.sessions.retrieve.mockResolvedValueOnce({
      id: 'sesn_other',
      status: 'idle',
      agent: { id: 'a', name: 'X' },
      metadata: {} as never,
      usage: {} as never,
      budget: null as never,
    })
    expect((await handleTeamRequest(req('POST', '/api/team/sessions/sesn_other/messages', { text: 'hi' }), deps)).status).toBe(404)
  })

  it('409 with a friendly message when the budget is used up', async () => {
    const { deps, m } = await setupDeps()
    m.api.sessions.events.list.mockImplementation(() => iter([{ id: 'u1', type: 'user.message' }]))
    m.api.sessions.events.send.mockRejectedValueOnce(
      apiError400('Only settle events are accepted while the session is paused at its budget (budget_reached)'),
    )
    const res = await handleTeamRequest(req('POST', '/api/team/sessions/sesn_test1/messages', { text: 'go on' }), deps)
    expect(res.status).toBe(409)
    expect(String((await body(res)).error)).toMatch(/budget/i)
  })
})

describe('events, confirm, interrupt', () => {
  it('returns normalized events after the cursor, labelled by persona, with status', async () => {
    const { deps, m } = await setupDeps()
    const t = (s: number) => new Date(Date.UTC(2026, 11, 1, 15, 31, s)).toISOString()
    m.api.sessions.events.list.mockImplementation(() =>
      iter([
        { id: 'e1', type: 'user.message', processed_at: t(1), content: [{ type: 'text', text: 'Hi' }] },
        { id: 'e2', type: 'agent.message', processed_at: t(2), content: [{ type: 'text', text: 'Hello' }] },
        { id: 'e3', type: 'agent.tool_use', processed_at: t(5), name: 'bash', input: { command: 'rm -rf dist' }, evaluated_permission: 'ask', session_thread_id: 'sthr_n' },
        { id: 'e4', type: 'session.status_idle', processed_at: t(6), stop_reason: { type: 'requires_action', event_ids: ['e3'] } },
      ]),
    )
    m.api.sessions.threads.list.mockImplementation(() =>
      iter([
        { id: 'sthr_p', parent_thread_id: null, workflow_run_id: null, agent: { type: 'agent', id: 'agent_ace', name: 'Ace' }, updated_at: t(6) },
        { id: 'sthr_n', parent_thread_id: 'sthr_p', workflow_run_id: null, agent: { type: 'agent', id: 'zzz', name: 'Nova' }, updated_at: t(5) },
      ]),
    )
    m.api.sessions.threads.events.list.mockImplementation(() =>
      iter([
        { id: 'c1', type: 'agent.tool_use', processed_at: t(3), name: 'edit', input: { file_path: '/workspace/blackjack21/src/a.tsx' }, evaluated_permission: 'allow' },
        { id: 'c2', type: 'agent.message', processed_at: t(4), content: [{ type: 'text', text: 'internal' }] }, // not shown from child threads
      ]),
    )

    const res = await handleTeamRequest(req('GET', '/api/team/sessions/sesn_test1/events?after=e1'), deps)
    expect(res.status).toBe(200)
    const b = await body(res)
    expect(b.status).toBe('requires_action')
    expect(b.spentUsd).toBe(1.25)
    expect(b.budgetUsd).toBe(10)
    const events = b.events as Array<{ id: string; kind: string; agent?: string; text?: string; toolUseId?: string }>
    expect(events.map((e) => e.id)).toEqual(['e2', 'c1', 'e3', 'e4'])
    expect(events[1]).toMatchObject({ kind: 'tool', agent: 'Nova', text: 'edited src/a.tsx' })
    expect(events[2]).toMatchObject({ kind: 'confirm_request', agent: 'Nova', toolUseId: 'e3' })
  })

  it('rejects a malformed cursor', async () => {
    const { deps } = await setupDeps()
    expect((await handleTeamRequest(req('GET', '/api/team/sessions/sesn_test1/events?after=../x'), deps)).status).toBe(400)
  })

  it('confirm sends user.tool_confirmation; interrupt sends user.interrupt', async () => {
    const { deps, m } = await setupDeps()
    let res = await handleTeamRequest(req('POST', '/api/team/sessions/sesn_test1/confirm', { toolUseId: 'sevt_1', decision: 'deny' }), deps)
    expect(res.status).toBe(200)
    expect(m.api.sessions.events.send.mock.calls[0][1]).toMatchObject({
      events: [{ type: 'user.tool_confirmation', tool_use_id: 'sevt_1', result: 'deny' }],
    })
    res = await handleTeamRequest(req('POST', '/api/team/sessions/sesn_test1/confirm', { toolUseId: 'sevt_1', decision: 'maybe' }), deps)
    expect(res.status).toBe(400)

    res = await handleTeamRequest(req('POST', '/api/team/sessions/sesn_test1/interrupt'), deps)
    expect(res.status).toBe(200)
    expect(m.api.sessions.events.send.mock.calls[1][1]).toEqual({ events: [{ type: 'user.interrupt' }] })
  })
})

describe('branches and publish', () => {
  it('publish merges and returns the sha', async () => {
    const { deps, github } = await setupDeps()
    const res = await handleTeamRequest(req('POST', '/api/team/publish', { branch: 'agent/20261201-1530-ui-designer' }), deps)
    expect(await body(res)).toEqual({ ok: true, sha: 'merged1' })
    expect(github.mergeToMain).toHaveBeenCalledWith('agent/20261201-1530-ui-designer')
  })

  it('publish: 400 for a non-agent branch, 409 JSON error on conflict', async () => {
    const { deps, github } = await setupDeps()
    expect((await handleTeamRequest(req('POST', '/api/team/publish', { branch: 'main' }), deps)).status).toBe(400)
    vi.mocked(github.mergeToMain).mockRejectedValueOnce(new GitHubError(409, 'Merge conflict: resolve it'))
    const res = await handleTeamRequest(req('POST', '/api/team/publish', { branch: 'agent/x-1' }), deps)
    expect(res.status).toBe(409)
    expect(await body(res)).toEqual({ error: 'Merge conflict: resolve it' })
  })

  it('unexpected errors become a generic 500 with secrets redacted from logs', async () => {
    const { deps, github } = await setupDeps()
    vi.mocked(github.listAgentBranches).mockRejectedValueOnce(new Error(`exploded with ${ENV.GITHUB_TOKEN}`))
    const res = await handleTeamRequest(req('GET', '/api/team/branches'), deps)
    expect(res.status).toBe(500)
    expect(await body(res)).toEqual({ error: 'Internal error' })
    const logged = vi.mocked(deps.log!).mock.calls.map((c) => c[0]).join('\n')
    expect(logged).not.toContain(ENV.GITHUB_TOKEN)
  })
})
