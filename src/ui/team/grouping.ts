import type { SessionStatus, TeamEvent } from './types'

/**
 * Turns the flat TeamEvent stream into transcript items:
 * - user / agent_text -> chat bubbles
 * - runs of tool / tool_result / status -> one collapsible activity group
 *   (a tool_result folds into the tool row before it as its detail)
 * - thread -> "Ace → Vance: …" row
 * - confirm_request -> inline Allow / Deny card
 * - error -> friendly error row
 */

export type ActivityRow = { id: string; agent?: string; text: string; detail?: string; kind: 'tool' | 'tool_result' | 'status' }

export type TranscriptItem =
  | { type: 'message'; id: string; role: 'user' | 'agent'; agent?: string; text: string; createdAt: string }
  | { type: 'activity'; id: string; rows: ActivityRow[]; agents: string[] }
  | { type: 'thread'; id: string; text: string }
  | { type: 'confirm'; id: string; agent?: string; text: string; detail?: string; toolUseId?: string }
  | { type: 'error'; id: string; text: string }

/** "Nova · edited src/x.ts" (no double prefix if the summary already starts with the persona). */
export function activityLabel(row: { agent?: string; text: string }): string {
  if (!row.agent) return row.text
  return row.text.toLowerCase().startsWith(row.agent.toLowerCase()) ? row.text : `${row.agent} · ${row.text}`
}

/** "Ace → Vance: check the chart". Summaries that already contain an arrow are kept as sent. */
export function threadLabel(e: TeamEvent): string {
  const text = (e.text ?? '').trim()
  if (text.includes('→') || text.includes('->')) return text.replace('->', '→')
  return e.agent ? `${e.agent} → ${text}` : text
}

/** First line only, capped, and never a stack trace. */
export function friendlyError(text: string | undefined): string {
  const first = (text ?? '').trim().split('\n')[0].trim()
  if (!first || /\bat\s+\S+\s*\(|^\s*at\s/.test(first)) return 'The agent hit an error. Try again, or start a new conversation.'
  return first.length > 240 ? `${first.slice(0, 237)}…` : first
}

export function groupEvents(events: TeamEvent[]): TranscriptItem[] {
  const items: TranscriptItem[] = []
  let group: Extract<TranscriptItem, { type: 'activity' }> | null = null
  const close = () => {
    group = null
  }
  for (const e of events) {
    switch (e.kind) {
      case 'user':
      case 'agent_text': {
        close()
        if (!e.text?.trim()) break
        items.push({ type: 'message', id: e.id, role: e.kind === 'user' ? 'user' : 'agent', agent: e.agent, text: e.text, createdAt: e.createdAt })
        break
      }
      case 'tool':
      case 'tool_result':
      case 'status': {
        if (!group) {
          group = { type: 'activity', id: `act-${e.id}`, rows: [], agents: [] }
          items.push(group)
        }
        const g: Extract<TranscriptItem, { type: 'activity' }> = group
        const last = g.rows[g.rows.length - 1]
        if (e.kind === 'tool_result' && last && last.kind === 'tool' && last.agent === e.agent && last.detail === undefined) {
          // fold the result into the tool call it answers
          last.detail = e.detail ?? e.text
        } else {
          g.rows.push({ id: e.id, agent: e.agent, text: e.text?.trim() || (e.kind === 'tool_result' ? 'tool finished' : e.kind), detail: e.detail, kind: e.kind })
        }
        if (e.agent && !g.agents.includes(e.agent)) g.agents.push(e.agent)
        break
      }
      case 'thread':
        close()
        items.push({ type: 'thread', id: e.id, text: threadLabel(e) })
        break
      case 'confirm_request':
        close()
        items.push({ type: 'confirm', id: e.id, agent: e.agent, text: e.text?.trim() || 'An agent wants to run an action that needs your approval.', detail: e.detail, toolUseId: e.toolUseId })
        break
      case 'error':
        close()
        items.push({ type: 'error', id: e.id, text: friendlyError(e.text) })
        break
    }
  }
  return items
}

/** Merge a new page of events into the list, dropping ids we already have, keeping order. */
export function mergeEvents(prev: TeamEvent[], next: TeamEvent[]): TeamEvent[] {
  if (next.length === 0) return prev
  const seen = new Set(prev.map((e) => e.id))
  const fresh = next.filter((e) => !seen.has(e.id) && (seen.add(e.id), true))
  return fresh.length ? [...prev, ...fresh] : prev
}

/** The confirm_request that is still waiting, if any (the last one, while status is requires_action). */
export function pendingConfirmId(events: TeamEvent[], status: SessionStatus | null, answered: ReadonlySet<string>): string | null {
  if (status !== 'requires_action') return null
  for (let i = events.length - 1; i >= 0; i--) {
    const e = events[i]
    if (e.kind === 'confirm_request') return e.toolUseId && !answered.has(e.toolUseId) ? e.id : null
  }
  return null
}

export const STATUS_LABEL: Record<SessionStatus, string> = {
  running: 'Working…',
  requires_action: 'Waiting for you',
  idle: 'Idle',
  budget_reached: 'Budget reached',
  terminated: 'Ended',
}
