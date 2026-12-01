/**
 * Team Console types. Mirror of the contract in docs/architecture/team-console.md (HTTP API section).
 * Harbor's Netlify Functions are the source of truth: if the contract changes, change it there first.
 */

export type AgentInfo = { slug: string; persona: string; title: string; color: string; agentId?: string }

export type TeamEventKind = 'user' | 'agent_text' | 'tool' | 'tool_result' | 'thread' | 'status' | 'confirm_request' | 'error'

export type TeamEvent = {
  id: string
  createdAt: string
  kind: TeamEventKind
  /** Persona name of the speaking thread, e.g. 'Ace', 'Nova'. */
  agent?: string
  /** Markdown text for user/agent_text; one-line summary for tool/thread/status. */
  text?: string
  /** Optional longer detail (tool input or output excerpt, <= 2 KB). */
  detail?: string
  /** For confirm_request. */
  toolUseId?: string
}

export type SessionStatus = 'running' | 'idle' | 'requires_action' | 'terminated' | 'budget_reached'

/** GET /api/team/status */
export type StatusResponse = { configured: boolean; missing: string[]; agents: AgentInfo[]; setupDone: boolean }
/** POST /api/team/setup */
export type SetupResponse = { ok: true; agents: AgentInfo[] }
/** POST /api/team/sessions */
export type CreateSessionResponse = { sessionId: string; agent: string; branch: string; consoleUrl: string }
/** POST .../messages, .../confirm, .../interrupt */
export type OkResponse = { ok: true }
/** GET /api/team/sessions/:id/events */
export type EventsResponse = { status: SessionStatus; events: TeamEvent[] }
/** One `agent/*` branch. */
export type BranchInfo = { name: string; sha: string; aheadBy: number; compareUrl: string; previewUrl: string }
/** GET /api/team/branches */
export type BranchesResponse = { branches: BranchInfo[] }
/** POST /api/team/publish */
export type PublishResponse = { ok: true; sha: string }

export type ConfirmDecision = 'allow' | 'deny'

/** What the page remembers per agent (sessionStorage) so a reload resumes the conversation. */
export type StoredSession = { sessionId: string; branch: string; consoleUrl?: string }
