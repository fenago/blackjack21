// Normalizes Managed Agents session events into the Team Console's TeamEvent shape.
// Pure functions: no I/O, so they are unit-tested directly.
import { MOUNT_PATH } from './config.ts'
import type { TeamEvent, TeamSessionStatus } from './types.ts'

export const DETAIL_MAX = 2000
const SUMMARY_MAX = 140

/** Loose view of an event: the SDK union is wide and new types appear; read fields defensively. */
type Loose = { id?: unknown; type?: unknown; processed_at?: unknown; [k: string]: unknown }

export interface RawEntry {
  event: unknown
  /** Set when the event was read from a child thread's own event list. */
  threadId?: string
}

export interface NormalizeContext {
  /** Persona of the session's primary agent (the one the session was created for). */
  primaryPersona: string
  /** session_thread_id -> persona, from the thread list and session.thread_created events. */
  threadPersona: Map<string, string>
  /** Removes secrets from any text we pass on. */
  redact?: (s: string) => string
}

// ---------------------------------------------------------------------------
// Small helpers
// ---------------------------------------------------------------------------

function str(v: unknown): string | undefined {
  return typeof v === 'string' ? v : undefined
}

export function oneLine(text: string, max = SUMMARY_MAX): string {
  const line = text.replace(/\s+/g, ' ').trim()
  return line.length > max ? `${line.slice(0, max - 1)}…` : line
}

/** Excerpt ≤ max chars. Long text keeps its head and tail (test output ends with the verdict). */
export function excerpt(text: string, max = DETAIL_MAX): string {
  if (text.length <= max) return text
  const marker = '\n…\n'
  const head = Math.floor((max - marker.length) * 0.6)
  const tail = max - marker.length - head
  return text.slice(0, head) + marker + text.slice(text.length - tail)
}

export function textOf(content: unknown): string {
  if (!Array.isArray(content)) return ''
  return content
    .map((b) => (b && typeof b === 'object' && (b as Loose).type === 'text' ? str((b as Loose).text) ?? '' : ''))
    .filter(Boolean)
    .join('\n\n')
}

function relPath(p: unknown): string {
  const s = str(p) ?? ''
  return s.startsWith(`${MOUNT_PATH}/`) ? s.slice(MOUNT_PATH.length + 1) : s
}

// ---------------------------------------------------------------------------
// Tool summaries
// ---------------------------------------------------------------------------

/** One-line, past-tense summary of a tool call: "edited src/x.ts", "ran: npm test". */
export function summarizeTool(name: string, input: unknown, mcpServer?: string): string {
  const i = (input && typeof input === 'object' ? input : {}) as Record<string, unknown>
  switch (name) {
    case 'bash':
      return oneLine(`ran: ${str(i.command) ?? '(shell)'}`)
    case 'read':
      return oneLine(`read ${relPath(i.file_path)}`)
    case 'write':
      return oneLine(`wrote ${relPath(i.file_path)}`)
    case 'edit':
      return oneLine(`edited ${relPath(i.file_path)}`)
    case 'glob':
      return oneLine(`listed files: ${str(i.pattern) ?? ''}`)
    case 'grep':
      return oneLine(`searched for "${str(i.pattern) ?? ''}"${i.path ? ` in ${relPath(i.path)}` : ''}`)
    case 'web_fetch':
      return oneLine(`fetched ${str(i.url) ?? ''}`)
    case 'web_search':
      return oneLine(`searched the web: ${str(i.query) ?? ''}`)
    default:
      return oneLine(mcpServer ? `used ${mcpServer}.${name}` : `used ${name}`)
  }
}

/** Longer detail for a tool call (≤ 2 KB): the command, or the input as JSON. */
export function toolDetail(name: string, input: unknown): string | undefined {
  const i = (input && typeof input === 'object' ? input : {}) as Record<string, unknown>
  if (name === 'bash' && typeof i.command === 'string') return excerpt(i.command)
  if (name === 'edit') {
    return excerpt(`${relPath(i.file_path)}\n--- old\n${str(i.old_string) ?? ''}\n+++ new\n${str(i.new_string) ?? ''}`)
  }
  if (name === 'write') return excerpt(`${relPath(i.file_path)}\n${str(i.content) ?? ''}`)
  const json = JSON.stringify(i)
  return json === '{}' ? undefined : excerpt(json)
}

// ---------------------------------------------------------------------------
// Normalization
// ---------------------------------------------------------------------------

const ERROR_HINTS: Record<string, string> = {
  repository_authentication_error: 'GitHub rejected the repository token (check GITHUB_TOKEN)',
  repository_forbidden_error: 'GitHub refused access to the repository (check the token permissions)',
  repository_not_found_error: 'Repository not found (check GITHUB_REPO and the token scope)',
  repository_checkout_error: 'Could not check out the branch',
  repository_clone_error: 'Could not clone the repository',
  billing_error: 'Anthropic billing problem (check the Console billing page)',
  model_overloaded_error: 'The model is overloaded; the agent will retry',
  model_rate_limited_error: 'Rate limited; the agent will retry',
}

/**
 * Normalize events (primary thread + child threads) into TeamEvents, oldest first.
 * Events still queued (processed_at null) are skipped until processed, so cursor
 * positions never move.
 */
export function normalizeEvents(entries: RawEntry[], ctx: NormalizeContext): TeamEvent[] {
  const redact = ctx.redact ?? ((s: string) => s)
  const seen = new Set<string>()
  const rows: Array<{ e: Loose; threadId?: string; t: number; order: number }> = []

  entries.forEach((entry, order) => {
    const e = entry.event as Loose
    const id = str(e?.id)
    const at = str(e?.processed_at)
    if (!id || !at || seen.has(id)) return
    seen.add(id)
    rows.push({ e, threadId: entry.threadId, t: Date.parse(at) || 0, order })
  })
  rows.sort((a, b) => a.t - b.t || a.order - b.order)

  // Learn thread personas from thread_created events too (covers threads not in the list).
  const threadPersona = new Map(ctx.threadPersona)
  for (const { e } of rows) {
    if (e.type === 'session.thread_created' && str(e.session_thread_id) && str(e.agent_name)) {
      if (!threadPersona.has(e.session_thread_id as string)) {
        threadPersona.set(e.session_thread_id as string, e.agent_name as string)
      }
    }
  }
  const toolNames = new Map<string, string>()
  const out: TeamEvent[] = []

  for (const { e, threadId } of rows) {
    const base = { id: e.id as string, createdAt: e.processed_at as string }
    const tid = threadId ?? str(e.session_thread_id)
    const agent = (tid && threadPersona.get(tid)) || ctx.primaryPersona
    const push = (ev: Omit<TeamEvent, 'id' | 'createdAt'>) => {
      const clean: TeamEvent = { ...base, ...ev }
      if (clean.text !== undefined) clean.text = redact(clean.text)
      if (clean.detail !== undefined) clean.detail = redact(clean.detail)
      out.push(clean)
    }

    switch (e.type) {
      case 'user.message': {
        const text = stripBranchNote(textOf(e.content))
        push({ kind: 'user', text })
        break
      }
      case 'agent.message': {
        const text = textOf(e.content)
        if (text) push({ kind: 'agent_text', agent, text })
        break
      }
      case 'agent.tool_use':
      case 'agent.mcp_tool_use':
      case 'agent.custom_tool_use': {
        const name = str(e.name) ?? 'tool'
        const server = str(e.mcp_server_name)
        toolNames.set(base.id, name)
        const summary = summarizeTool(name, e.input, server)
        const detail = toolDetail(name, e.input)
        if (e.evaluated_permission === 'ask') {
          push({ kind: 'confirm_request', agent, text: `wants to run a step that needs your OK: ${summary}`, detail, toolUseId: base.id })
        } else if (e.evaluated_permission === 'deny') {
          push({ kind: 'tool', agent, text: `blocked (high risk): ${summary}`, detail })
        } else {
          push({ kind: 'tool', agent, text: summary, detail })
        }
        break
      }
      case 'agent.tool_result':
      case 'agent.mcp_tool_result': {
        const useId = str(e.tool_use_id) ?? str(e.mcp_tool_use_id)
        const name = (useId && toolNames.get(useId)) || 'tool'
        const body = textOf(e.content)
        push({
          kind: 'tool_result',
          agent,
          text: e.is_error ? `${name} failed` : `${name} output`,
          ...(body ? { detail: excerpt(body) } : {}),
        })
        break
      }
      case 'user.tool_confirmation': {
        const target = str(e.tool_use_id)
        push({
          kind: 'status',
          text: e.result === 'allow' ? 'You allowed the step' : 'You denied the step',
          ...(target ? { toolUseId: target } : {}),
        })
        break
      }
      case 'user.interrupt':
        push({ kind: 'status', text: 'You stopped the agent' })
        break
      case 'session.thread_created': {
        const who = str(e.agent_name) ?? 'a specialist'
        if (who === 'anthropic.advisor') break
        push({
          kind: 'thread',
          agent: ctx.primaryPersona,
          text: e.workflow_run_id ? `${ctx.primaryPersona}'s workflow started ${who}` : `${ctx.primaryPersona} brought in ${who}`,
        })
        break
      }
      case 'agent.thread_message_sent': {
        const to = str(e.to_agent_name) ?? threadPersona.get(str(e.to_session_thread_id) ?? '') ?? 'a specialist'
        const body = textOf(e.content)
        push({
          kind: 'thread',
          agent,
          text: oneLine(`${agent} asked ${to} to ${body || '…'}`),
          ...(body ? { detail: excerpt(body) } : {}),
        })
        break
      }
      case 'agent.thread_message_received': {
        const from = str(e.from_agent_name) ?? threadPersona.get(str(e.from_session_thread_id) ?? '') ?? 'A specialist'
        if (from === 'anthropic.advisor') break
        const body = textOf(e.content)
        if (body) push({ kind: 'agent_text', agent: from, text: body })
        break
      }
      case 'session.status_running':
        push({ kind: 'status', agent, text: `${agent} is working` })
        break
      case 'session.status_rescheduled':
        push({ kind: 'status', agent, text: 'Recovering from a temporary error' })
        break
      case 'session.status_idle': {
        const reason = str((e.stop_reason as Loose | undefined)?.type)
        if (reason === 'requires_action') push({ kind: 'status', agent, text: 'Waiting for your OK' })
        else if (reason === 'budget_reached') push({ kind: 'status', agent, text: 'Session budget reached: the agent paused' })
        else if (reason === 'retries_exhausted') push({ kind: 'error', agent, text: 'The agent stopped after repeated errors' })
        else if (reason === 'refusal') push({ kind: 'status', agent, text: 'The agent declined to continue' })
        else push({ kind: 'status', agent, text: `${agent} is done and waiting for you` })
        break
      }
      case 'session.status_terminated':
        push({ kind: 'status', agent, text: 'Session ended' })
        break
      case 'session.error': {
        const err = (e.error ?? {}) as Loose
        const type = str(err.type) ?? 'error'
        const message = str(err.message)
        const hint = ERROR_HINTS[type]
        push({ kind: 'error', agent, text: hint ?? message ?? type, ...(hint && message ? { detail: excerpt(message) } : {}) })
        break
      }
      case 'workflow_run.created':
        push({ kind: 'thread', agent, text: oneLine(`${agent} started a workflow run: ${str(e.name) ?? 'run'}`) })
        break
      case 'workflow_run.status_ended': {
        const result = str((e.result as Loose | undefined)?.type) ?? 'ended'
        push({ kind: result === 'error' ? 'error' : 'status', agent, text: `Workflow run ${result}` })
        break
      }
      case 'workflow_run.error': {
        const err = (e.error ?? {}) as Loose
        push({ kind: 'error', agent, text: oneLine(`Workflow run error: ${str(err.message) ?? str(err.type) ?? 'unknown'}`) })
        break
      }
      default:
        // agent.thinking, span.*, session.usage, session.updated, thread status changes,
        // system.message, context compaction: not shown in the console.
        break
    }
  }
  return out
}

/** Events strictly after the cursor id. Missing or unknown cursor: the full history. */
export function sliceAfter(events: TeamEvent[], after: string | null | undefined): TeamEvent[] {
  if (!after) return events
  const idx = events.findIndex((e) => e.id === after)
  return idx < 0 ? events : events.slice(idx + 1)
}

/** Session status for the console, from the session object and the latest idle event. */
export function deriveStatus(sessionStatus: string, primaryEvents: unknown[]): TeamSessionStatus {
  if (sessionStatus === 'terminated') return 'terminated'
  if (sessionStatus === 'running' || sessionStatus === 'rescheduling') return 'running'
  for (let i = primaryEvents.length - 1; i >= 0; i--) {
    const e = primaryEvents[i] as Loose
    if (e?.type === 'session.status_idle') {
      const reason = str((e.stop_reason as Loose | undefined)?.type)
      if (reason === 'requires_action') {
        // Once every pending call has a user.tool_confirmation after this idle (even one
        // still queued), the session is about to resume: report running, not requires_action.
        const pending = (e.stop_reason as Loose).event_ids
        const answered = new Set(
          primaryEvents
            .slice(i + 1)
            .filter((x) => (x as Loose)?.type === 'user.tool_confirmation')
            .map((x) => str((x as Loose).tool_use_id)),
        )
        if (Array.isArray(pending) && pending.length > 0 && pending.every((id) => answered.has(str(id)))) return 'running'
        return 'requires_action'
      }
      if (reason === 'budget_reached') return 'budget_reached'
      return 'idle'
    }
  }
  return 'idle'
}

// ---------------------------------------------------------------------------
// Branch note (first message of a session)
// ---------------------------------------------------------------------------

export function branchNote(branch: string): string {
  return (
    `Session branch: ${branch}. Create it from main if it doesn't exist (git checkout -b ${branch}), ` +
    `commit your work there and push with \`git push -u origin ${branch}\`. Never push to main.`
  )
}

const NOTE_RE = /^\[Team Console note: [^\]]*\]\n\n/

/** Fallback when system.message is refused: a bracketed note in the user message. */
export function withBracketedNote(text: string, branch: string): string {
  return `[Team Console note: ${branchNote(branch)}]\n\n${text}`
}

export function stripBranchNote(text: string): string {
  return text.replace(NOTE_RE, '')
}
