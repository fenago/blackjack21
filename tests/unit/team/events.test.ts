// @vitest-environment node
import { describe, expect, it } from 'vitest'
import {
  branchNote,
  deriveStatus,
  DETAIL_MAX,
  excerpt,
  normalizeEvents,
  sliceAfter,
  stripBranchNote,
  summarizeTool,
  withBracketedNote,
  type NormalizeContext,
} from '../../../netlify/functions/_lib/events.ts'

const ctx = (extra: Partial<NormalizeContext> = {}): NormalizeContext => ({
  primaryPersona: 'Ace',
  threadPersona: new Map([['sthr_vance', 'Vance']]),
  ...extra,
})
let clock = 0
const at = () => new Date(Date.UTC(2026, 11, 1, 15, 30, clock++)).toISOString()
const text = (t: string) => [{ type: 'text', text: t }]

describe('summarizeTool', () => {
  it('writes one-line, human summaries', () => {
    expect(summarizeTool('bash', { command: 'npm test' })).toBe('ran: npm test')
    expect(summarizeTool('edit', { file_path: '/workspace/blackjack21/src/ui/Play.tsx' })).toBe('edited src/ui/Play.tsx')
    expect(summarizeTool('write', { file_path: '/tmp/x.md', content: '…' })).toBe('wrote /tmp/x.md')
    expect(summarizeTool('read', { file_path: '/workspace/blackjack21/README.md' })).toBe('read README.md')
    expect(summarizeTool('grep', { pattern: 'Shoe', path: '/workspace/blackjack21/src' })).toBe('searched for "Shoe" in src')
    expect(summarizeTool('list_issues', {}, 'github')).toBe('used github.list_issues')
  })
  it('collapses multi-line commands and caps the length', () => {
    const s = summarizeTool('bash', { command: `cd x &&\n  ${'a'.repeat(300)}` })
    expect(s.startsWith('ran: cd x && a')).toBe(true)
    expect(s.length).toBeLessThanOrEqual(140)
    expect(s).not.toContain('\n')
  })
})

describe('excerpt', () => {
  it('keeps short text and trims long text to ≤ 2 KB with head and tail', () => {
    expect(excerpt('short')).toBe('short')
    const long = `HEAD${'x'.repeat(10_000)}TAIL`
    const e = excerpt(long)
    expect(e.length).toBeLessThanOrEqual(DETAIL_MAX)
    expect(e.startsWith('HEAD')).toBe(true)
    expect(e.endsWith('TAIL')).toBe(true)
  })
})

describe('normalizeEvents', () => {
  it('maps the main event types to TeamEvents in time order', () => {
    const events = [
      { id: 'e1', type: 'user.message', processed_at: at(), content: text('Make the cards bigger') },
      { id: 'e2', type: 'session.status_running', processed_at: at() },
      { id: 'e3', type: 'agent.thinking', processed_at: at() },
      { id: 'e4', type: 'agent.message', processed_at: at(), content: text('On it.') },
      { id: 'e5', type: 'agent.tool_use', processed_at: at(), name: 'bash', input: { command: 'npm test' }, evaluated_permission: 'allow' },
      { id: 'e6', type: 'agent.tool_result', processed_at: at(), tool_use_id: 'e5', content: text('All tests passed') },
      { id: 'e7', type: 'session.thread_created', processed_at: at(), session_thread_id: 'sthr_nova', agent_name: 'Nova', workflow_run_id: null },
      { id: 'e8', type: 'agent.thread_message_sent', processed_at: at(), to_session_thread_id: 'sthr_nova', to_agent_name: 'Nova', content: text('enlarge PlayingCard on desktop') },
      { id: 'e9', type: 'agent.thread_message_received', processed_at: at(), from_session_thread_id: 'sthr_nova', from_agent_name: 'Nova', content: text('Done: edited PlayingCard.tsx') },
      { id: 'e10', type: 'span.model_request_end', processed_at: at() },
      { id: 'e11', type: 'session.status_idle', processed_at: at(), stop_reason: { type: 'end_turn' } },
    ]
    const out = normalizeEvents(events.map((event) => ({ event })), ctx())
    expect(out.map((e) => [e.id, e.kind])).toEqual([
      ['e1', 'user'],
      ['e2', 'status'],
      ['e4', 'agent_text'],
      ['e5', 'tool'],
      ['e6', 'tool_result'],
      ['e7', 'thread'],
      ['e8', 'thread'],
      ['e9', 'agent_text'],
      ['e11', 'status'],
    ])
    const byId = Object.fromEntries(out.map((e) => [e.id, e]))
    expect(byId.e1.text).toBe('Make the cards bigger')
    expect(byId.e4).toMatchObject({ agent: 'Ace', text: 'On it.' })
    expect(byId.e5).toMatchObject({ agent: 'Ace', text: 'ran: npm test', detail: 'npm test' })
    expect(byId.e6).toMatchObject({ text: 'bash output', detail: 'All tests passed' })
    expect(byId.e7.text).toBe('Ace brought in Nova')
    expect(byId.e8.text).toBe('Ace asked Nova to enlarge PlayingCard on desktop')
    expect(byId.e9).toMatchObject({ kind: 'agent_text', agent: 'Nova', text: 'Done: edited PlayingCard.tsx' })
    expect(out.every((e) => typeof e.createdAt === 'string')).toBe(true)
  })

  it('turns an "ask" tool call into a confirm_request with the event id as toolUseId, labelled by thread', () => {
    const out = normalizeEvents(
      [
        {
          event: {
            id: 'sevt_ask',
            type: 'agent.tool_use',
            processed_at: at(),
            name: 'bash',
            input: { command: 'git push --force' },
            evaluated_permission: 'ask',
            session_thread_id: 'sthr_vance',
          },
        },
        { event: { id: 'sevt_ok', type: 'user.tool_confirmation', processed_at: at(), tool_use_id: 'sevt_ask', result: 'allow' } },
      ],
      ctx(),
    )
    expect(out[0]).toMatchObject({ kind: 'confirm_request', agent: 'Vance', toolUseId: 'sevt_ask' })
    expect(out[0].text).toContain('ran: git push --force')
    expect(out[1]).toMatchObject({ kind: 'status', toolUseId: 'sevt_ask', text: 'You allowed the step' })
  })

  it('labels child-thread events with the thread persona and dedupes cross-posted events', () => {
    const tool = { id: 'c1', type: 'agent.tool_use', processed_at: at(), name: 'edit', input: { file_path: '/workspace/blackjack21/src/a.ts' }, evaluated_permission: 'allow' }
    const out = normalizeEvents(
      [
        { event: tool },
        { event: tool, threadId: 'sthr_vance' }, // same id seen twice
        { event: { id: 'c2', type: 'agent.tool_result', processed_at: at(), tool_use_id: 'c1', is_error: true, content: text('boom') }, threadId: 'sthr_vance' },
      ],
      ctx(),
    )
    expect(out).toHaveLength(2)
    expect(out[1]).toMatchObject({ kind: 'tool_result', agent: 'Vance', text: 'edit failed', detail: 'boom' })
  })

  it('skips queued events (processed_at null) so cursors never move', () => {
    const out = normalizeEvents([{ event: { id: 'q', type: 'user.message', processed_at: null, content: text('hi') } }], ctx())
    expect(out).toEqual([])
  })

  it('maps errors and stop reasons, and redacts secrets', () => {
    const out = normalizeEvents(
      [
        { event: { id: 'x1', type: 'session.error', processed_at: at(), error: { type: 'repository_authentication_error', message: 'bad token ghp_ABCDEFGHIJKLMNOP' } } },
        { event: { id: 'x2', type: 'session.status_idle', processed_at: at(), stop_reason: { type: 'budget_reached' } } },
        { event: { id: 'x3', type: 'session.status_idle', processed_at: at(), stop_reason: { type: 'retries_exhausted' } } },
        { event: { id: 'x4', type: 'session.status_terminated', processed_at: at() } },
      ],
      ctx({ redact: (s) => s.replace(/ghp_\w+/g, '[redacted]') }),
    )
    expect(out[0]).toMatchObject({ kind: 'error', text: expect.stringContaining('GITHUB_TOKEN'), detail: 'bad token [redacted]' })
    expect(out[1]).toMatchObject({ kind: 'status', text: expect.stringContaining('budget') })
    expect(out[2].kind).toBe('error')
    expect(out[3]).toMatchObject({ kind: 'status', text: 'Session ended' })
  })

  it('hides the bracketed branch note from the echoed user message', () => {
    const msg = withBracketedNote('Fix the footer', 'agent/20261201-1530-orchestrator')
    expect(msg).toContain('agent/20261201-1530-orchestrator')
    expect(stripBranchNote(msg)).toBe('Fix the footer')
    const out = normalizeEvents([{ event: { id: 'u', type: 'user.message', processed_at: at(), content: text(msg) } }], ctx())
    expect(out[0].text).toBe('Fix the footer')
    expect(branchNote('agent/x')).toContain('Never push to main')
  })
})

describe('sliceAfter', () => {
  const evs = ['a', 'b', 'c', 'd'].map((id) => ({ id, createdAt: '', kind: 'status' as const }))
  it('returns events strictly after the cursor', () => {
    expect(sliceAfter(evs, 'b').map((e) => e.id)).toEqual(['c', 'd'])
    expect(sliceAfter(evs, 'd')).toEqual([])
  })
  it('returns the full history for no or unknown cursor', () => {
    expect(sliceAfter(evs, undefined)).toHaveLength(4)
    expect(sliceAfter(evs, 'zzz')).toHaveLength(4)

  })
})

describe('deriveStatus', () => {
  const idle = (type: string) => ({ type: 'session.status_idle', stop_reason: { type } })
  it('maps session status and the latest idle stop reason', () => {
    expect(deriveStatus('running', [])).toBe('running')
    expect(deriveStatus('rescheduling', [])).toBe('running')
    expect(deriveStatus('terminated', [])).toBe('terminated')
    expect(deriveStatus('idle', [idle('end_turn')])).toBe('idle')
    expect(deriveStatus('idle', [idle('end_turn'), idle('requires_action')])).toBe('requires_action')
    expect(deriveStatus('idle', [idle('budget_reached')])).toBe('budget_reached')
    expect(deriveStatus('idle', [])).toBe('idle')
  })
  it('leaves requires_action as soon as every pending call is answered', () => {
    const ask = { type: 'session.status_idle', stop_reason: { type: 'requires_action', event_ids: ['t1', 't2'] } }
    const conf = (id: string) => ({ type: 'user.tool_confirmation', tool_use_id: id, processed_at: null })
    expect(deriveStatus('idle', [ask, conf('t1')])).toBe('requires_action')
    expect(deriveStatus('idle', [ask, conf('t1'), conf('t2')])).toBe('running')
  })
})
