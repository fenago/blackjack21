import { FALLBACK_AGENTS } from './agents'
import type { FetchLike } from './api'
import type { SessionStatus, TeamEvent } from './types'

/**
 * Dev-only canned backend for /team?mock=1 (also ?mock=setup and ?mock=unconfigured).
 * Loaded through a dynamic import that is only reachable in `vite dev` or a build made with
 * VITE_TEAM_MOCK=1, so it never ships in the production bundle. Any passcode works except "wrong".
 */

type MockSession = { agent: string; branch: string; status: SessionStatus; events: TeamEvent[]; run: number }
type Step = { delay: number; event?: Omit<TeamEvent, 'id' | 'createdAt'>; status?: SessionStatus }

const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } })

const persona = (slug: string) => FALLBACK_AGENTS.find((a) => a.slug === slug)?.persona ?? 'Agent'

export const MOCK_DEMO_SESSION = 'mock-demo'
export const MOCK_DEMO_BRANCH = 'agent/20261201-0912-orchestrator'

function demoHistory(): TeamEvent[] {
  const t0 = Date.parse('2026-12-01T09:12:00Z')
  const ev = (n: number, e: Omit<TeamEvent, 'id' | 'createdAt'>): TeamEvent => ({ id: `demo-${n}`, createdAt: new Date(t0 + n * 9000).toISOString(), ...e })
  return [
    ev(1, { kind: 'user', text: 'Can the coach hint show **why** a move is right, in one short sentence? Keep it readable on phones.' }),
    ev(2, {
      kind: 'agent_text',
      agent: 'Ace',
      text: 'Good idea. Plan:\n\n1. **Vance** writes one-line reasons for each chart cell.\n2. **Nova** shows the reason under the hint, wrapping on phones.\n3. **Vera** checks it on a 390 px screen.\n\nI will report back with the branch.',
    }),
    ev(3, { kind: 'thread', agent: 'Ace', text: 'Ace → Vance: write a one-sentence reason for each basic-strategy action' }),
    ev(4, { kind: 'tool', agent: 'Vance', text: 'read data/strategy/basic-6d-s17-das.json' }),
    ev(5, { kind: 'tool', agent: 'Vance', text: 'edited src/strategies/coach.ts', detail: '+ reason: "Dealer 6 busts often, so let them take the risk."' }),
    ev(6, { kind: 'tool_result', agent: 'Vance', text: 'ok', detail: '1 file changed, 24 insertions(+)' }),
    ev(7, { kind: 'tool', agent: 'Vance', text: 'ran npm test -- strategies' }),
    ev(8, { kind: 'tool_result', agent: 'Vance', text: 'passed', detail: 'Test Files 6 passed (6)\nTests 88 passed (88)' }),
    ev(9, { kind: 'thread', agent: 'Ace', text: 'Ace → Nova: render the reason under the coach hint' }),
    ev(10, { kind: 'tool', agent: 'Nova', text: 'edited src/components/play/CoachHint.tsx' }),
    ev(11, { kind: 'tool', agent: 'Nova', text: 'ran npm run build' }),
    ev(12, { kind: 'tool_result', agent: 'Nova', text: 'built in 4.1 s' }),
    ev(13, {
      kind: 'agent_text',
      agent: 'Nova',
      text: 'Done. The reason sits under the hint in `text-callout`, max two lines on a 390 px phone. Check it on the [Deploy Preview](https://example.netlify.app).',
    }),
    ev(14, {
      kind: 'confirm_request',
      agent: 'Ace',
      text: 'Push branch `agent/20261201-0912-orchestrator` to GitHub',
      detail: 'git push -u origin agent/20261201-0912-orchestrator',
      toolUseId: 'toolu_demo_push',
    }),
  ]
}

function replyScript(slug: string, text: string): Step[] {
  const me = persona(slug)
  const short = text.length > 60 ? `${text.slice(0, 57)}…` : text
  if (slug === 'orchestrator') {
    return [
      { delay: 600, status: 'running' },
      { delay: 900, event: { kind: 'agent_text', agent: 'Ace', text: `Got it. I'll ask **Juni** for the behavior and **Nova** to build it.` } },
      { delay: 900, event: { kind: 'thread', agent: 'Ace', text: `Ace → Juni: spec "${short}"` } },
      { delay: 900, event: { kind: 'tool', agent: 'Juni', text: 'edited docs/ux/micro-interactions.md' } },
      { delay: 900, event: { kind: 'thread', agent: 'Ace', text: 'Ace → Nova: build it from Juni\'s spec' } },
      { delay: 900, event: { kind: 'tool', agent: 'Nova', text: 'edited src/components/play/ActionBar.tsx' } },
      { delay: 900, event: { kind: 'tool', agent: 'Nova', text: 'ran npm test' } },
      { delay: 700, event: { kind: 'tool_result', agent: 'Nova', text: 'passed', detail: 'Tests 412 passed (412)' } },
      { delay: 900, event: { kind: 'agent_text', agent: 'Ace', text: 'All done and pushed. Open **View preview** in the Changes panel to try it.' } },
      { delay: 300, status: 'idle' },
    ]
  }
  return [
    { delay: 600, status: 'running' },
    { delay: 900, event: { kind: 'tool', agent: me, text: 'read CLAUDE.md' } },
    { delay: 900, event: { kind: 'tool', agent: me, text: 'searched the repo for related files' } },
    { delay: 900, event: { kind: 'agent_text', agent: me, text: `Here's my take on "${short}":\n\n- It fits the current spec.\n- No code change is needed yet.` } },
    { delay: 300, status: 'idle' },
  ]
}

export function createMockFetch(mode: string): FetchLike {
  const now = () => new Date().toISOString()
  let seq = 1000
  let setupDone = mode !== 'setup'
  const configured = mode !== 'unconfigured'
  const sessions = new Map<string, MockSession>()
  sessions.set(MOCK_DEMO_SESSION, { agent: 'orchestrator', branch: MOCK_DEMO_BRANCH, status: 'requires_action', events: demoHistory(), run: 0 })

  const play = (s: MockSession, steps: Step[]) => {
    let at = 0
    const run = ++s.run
    for (const step of steps) {
      at += step.delay
      setTimeout(() => {
        if (s.run !== run) return // interrupted
        if (step.status) s.status = step.status
        if (step.event) s.events.push({ id: `ev-${++seq}`, createdAt: now(), ...step.event })
      }, at)
    }
  }

  return async (input, init) => {
    await new Promise((r) => setTimeout(r, 180))
    const headers = new Headers(init?.headers)
    const pass = headers.get('x-team-passcode') ?? ''
    if (!pass || pass === 'wrong') return json({ error: 'Unauthorized' }, 401)
    const url = new URL(input, 'http://mock.local')
    const path = url.pathname.replace(/^\/api\/team/, '')
    const method = (init?.method ?? 'GET').toUpperCase()
    const body: Record<string, unknown> = init?.body ? (JSON.parse(String(init.body)) as Record<string, unknown>) : {}

    if (method === 'GET' && path === '/status')
      return json({ configured, missing: configured ? [] : ['ANTHROPIC_API_KEY', 'GITHUB_TOKEN'], agents: setupDone ? FALLBACK_AGENTS.map((a) => ({ ...a, agentId: `agent_${a.slug}` })) : [], setupDone })
    if (method === 'POST' && path === '/setup') {
      await new Promise((r) => setTimeout(r, 1800))
      setupDone = true
      return json({ ok: true, agents: FALLBACK_AGENTS })
    }
    if (method === 'POST' && path === '/sessions') {
      const agent = String(body.agent ?? 'orchestrator')
      const id = `mock-${++seq}`
      const d = new Date()
      const stamp = `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}-${String(d.getHours()).padStart(2, '0')}${String(d.getMinutes()).padStart(2, '0')}`
      const branch = `agent/${stamp}-${agent}`
      sessions.set(id, { agent, branch, status: 'idle', events: [], run: 0 })
      return json({ sessionId: id, agent, branch, consoleUrl: 'https://platform.claude.com/' })
    }
    if (method === 'GET' && path === '/branches')
      return json({
        branches: [
          { name: MOCK_DEMO_BRANCH, sha: '3f9c2ab', aheadBy: 3, compareUrl: 'https://github.com/', previewUrl: 'https://example.netlify.app' },
          { name: 'agent/20261130-1640-ui-designer', sha: 'a71e004', aheadBy: 1, compareUrl: 'https://github.com/', previewUrl: 'https://example.netlify.app' },
        ],
      })
    if (method === 'POST' && path === '/publish') {
      await new Promise((r) => setTimeout(r, 900))
      if (String(body.branch).includes('ui-designer')) return json({ error: 'Merge conflict: main has changed since this branch was made.' }, 409)
      return json({ ok: true, sha: '9b1d7e3' })
    }

    const m = /^\/sessions\/([^/]+)\/(messages|events|confirm|interrupt)$/.exec(path)
    const s = m ? sessions.get(decodeURIComponent(m[1])) : undefined
    if (m && !s) return json({ error: 'Session not found' }, 404)
    if (m && s) {
      const action = m[2]
      if (method === 'GET' && action === 'events') {
        const after = url.searchParams.get('after')
        const i = after ? s.events.findIndex((e) => e.id === after) : -1
        return json({ status: s.status, events: s.events.slice(i + 1) })
      }
      if (method === 'POST' && action === 'messages') {
        s.events.push({ id: `ev-${++seq}`, createdAt: now(), kind: 'user', text: String(body.text ?? '') })
        play(s, replyScript(s.agent, String(body.text ?? '')))
        return json({ ok: true })
      }
      if (method === 'POST' && action === 'confirm') {
        const allow = body.decision === 'allow'
        s.status = 'running'
        play(s, [
          { delay: 300, event: { kind: 'status', agent: 'Ace', text: allow ? 'approved by you' : 'denied by you' } },
          ...(allow ? [{ delay: 900, event: { kind: 'tool' as const, agent: 'Ace', text: `pushed ${s.branch}` } }] : []),
          { delay: 900, event: { kind: 'agent_text', agent: 'Ace', text: allow ? `Pushed \`${s.branch}\`. A Deploy Preview is building.` : 'Okay, I did not push. Tell me what to change.' } },
          { delay: 200, status: 'idle' },
        ])
        return json({ ok: true })
      }
      if (method === 'POST' && action === 'interrupt') {
        s.status = 'idle'
        s.run++
        s.events.push({ id: `ev-${++seq}`, createdAt: now(), kind: 'status', agent: persona(s.agent), text: 'stopped by you' })
        return json({ ok: true })
      }
    }
    return json({ error: 'Not found' }, 404)
  }
}
