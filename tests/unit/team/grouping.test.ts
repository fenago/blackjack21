import { describe, expect, it } from 'vitest'
import { activityLabel, friendlyError, groupEvents, mergeEvents, pendingConfirmId, threadLabel } from '@/ui/team/grouping'
import type { TeamEvent } from '@/ui/team/types'

let n = 0
const e = (kind: TeamEvent['kind'], extra: Partial<TeamEvent> = {}): TeamEvent => ({ id: `e${++n}`, createdAt: '2026-12-01T00:00:00Z', kind, ...extra })

describe('groupEvents', () => {
  it('groups consecutive tool activity into one collapsible item and folds results into their call', () => {
    const items = groupEvents([
      e('user', { text: 'Fix the hint' }),
      e('agent_text', { agent: 'Ace', text: 'On it' }),
      e('tool', { agent: 'Nova', text: 'edited src/a.tsx' }),
      e('tool', { agent: 'Nova', text: 'ran npm test' }),
      e('tool_result', { agent: 'Nova', text: 'passed', detail: '12 passed' }),
      e('status', { agent: 'Vera', text: 'started' }),
      e('agent_text', { agent: 'Nova', text: 'Done' }),
      e('tool', { agent: 'Ace', text: 'pushed branch' }),
    ])
    expect(items.map((i) => i.type)).toEqual(['message', 'message', 'activity', 'message', 'activity'])
    const g = items[2]
    if (g.type !== 'activity') throw new Error('expected activity')
    expect(g.rows).toHaveLength(3)
    expect(g.rows[1]).toMatchObject({ text: 'ran npm test', detail: '12 passed' })
    expect(g.agents).toEqual(['Nova', 'Vera'])
  })

  it('keeps a tool_result that has no matching call as its own row', () => {
    const items = groupEvents([e('tool_result', { agent: 'Dex', text: 'exit 1' })])
    expect(items).toHaveLength(1)
    expect(items[0].type === 'activity' && items[0].rows[0].text).toBe('exit 1')
  })

  it('breaks activity groups at thread, confirm and error events', () => {
    const items = groupEvents([
      e('tool', { agent: 'Ace', text: 'read file' }),
      e('thread', { agent: 'Ace', text: 'Vance: check the chart' }),
      e('tool', { agent: 'Vance', text: 'read chart' }),
      e('confirm_request', { agent: 'Ace', text: 'Push?', toolUseId: 't1' }),
      e('error', { text: 'TypeError: x is undefined\n    at foo (bar.js:1:1)' }),
    ])
    expect(items.map((i) => i.type)).toEqual(['activity', 'thread', 'activity', 'confirm', 'error'])
    expect(items[1].type === 'thread' && items[1].text).toBe('Ace → Vance: check the chart')
    expect(items[4].type === 'error' && items[4].text).toBe('TypeError: x is undefined')
  })

  it('skips empty messages', () => {
    expect(groupEvents([e('agent_text', { agent: 'Ace', text: '  ' })])).toEqual([])
  })
})

describe('labels', () => {
  it('prefixes activity with the persona once', () => {
    expect(activityLabel({ agent: 'Nova', text: 'edited src/x.ts' })).toBe('Nova · edited src/x.ts')
    expect(activityLabel({ agent: 'Nova', text: 'Nova edited src/x.ts' })).toBe('Nova edited src/x.ts')
  })
  it('keeps thread summaries that already have an arrow', () => {
    expect(threadLabel(e('thread', { agent: 'Ace', text: 'Ace -> Dex: fix it' }))).toBe('Ace → Dex: fix it')
  })
  it('never shows a stack trace line', () => {
    expect(friendlyError('    at Object.<anonymous> (x.js:1:1)')).toMatch(/hit an error/)
  })
})

describe('mergeEvents and pendingConfirmId', () => {
  it('dedupes by id and keeps order', () => {
    const a = e('user', { text: 'a' })
    const b = e('agent_text', { text: 'b' })
    const prev = [a]
    expect(mergeEvents(prev, [])).toBe(prev)
    expect(mergeEvents(prev, [a, b, b]).map((x) => x.id)).toEqual([a.id, b.id])
  })
  it('finds the open confirm only while waiting and unanswered', () => {
    const c = e('confirm_request', { toolUseId: 'tu' })
    expect(pendingConfirmId([c], 'requires_action', new Set())).toBe(c.id)
    expect(pendingConfirmId([c], 'running', new Set())).toBeNull()
    expect(pendingConfirmId([c], 'requires_action', new Set(['tu']))).toBeNull()
  })
})
