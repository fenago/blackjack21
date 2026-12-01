import type {
  BranchesResponse,
  ConfirmDecision,
  CreateSessionResponse,
  EventsResponse,
  OkResponse,
  PublishResponse,
  SetupResponse,
  StatusResponse,
} from './types'

/**
 * Thin client for Harbor's Team Console functions (contract: docs/architecture/team-console.md).
 * Every call sends `x-team-passcode`. Errors are always friendly: raw bodies and stacks never reach the UI.
 */
export const TEAM_API_BASE = '/api/team'

export type FetchLike = (input: string, init?: RequestInit) => Promise<Response>

/** 401: the passcode is missing or wrong. The page shows the gate again. */
export class TeamAuthError extends Error {
  constructor() {
    super('Your passcode was not accepted. Please enter it again.')
    this.name = 'TeamAuthError'
  }
}

/** Any other failure, with a message that is safe to show. */
export class TeamApiError extends Error {
  readonly status: number
  constructor(message: string, status: number) {
    super(message)
    this.name = 'TeamApiError'
    this.status = status
  }
}

/** Accept a server `error`/`message` string only if it looks like a sentence, not a stack trace or HTML. */
export function safeServerMessage(body: unknown): string | null {
  if (!body || typeof body !== 'object') return null
  const rec = body as Record<string, unknown>
  const raw = typeof rec.error === 'string' ? rec.error : typeof rec.message === 'string' ? rec.message : null
  if (!raw) return null
  const msg = raw.trim()
  if (!msg || msg.length > 240 || /\n|\bat\s+\S+\s*\(|<[a-z!/]|Error:\s*\w+Error/i.test(msg)) return null
  return msg
}

function friendlyForStatus(status: number): string {
  if (status === 403) return "The team service refused that request."
  if (status === 404) return "That item wasn't found. It may have expired."
  if (status === 409) return 'That conflicts with a change already on the live site. Check the diff, then try again.'
  if (status === 429) return 'The team is busy right now. Wait a moment and try again.'
  if (status >= 500) return `The team service had a problem (HTTP ${status}). Try again in a moment.`
  return `The request didn't go through (HTTP ${status}).`
}

export const NETWORK_MESSAGE = "Can't reach the team service. Check your connection and try again."

export function errorMessage(err: unknown): string {
  if (err instanceof TeamAuthError || err instanceof TeamApiError) return err.message
  return 'Something went wrong. Try again in a moment.'
}

export interface TeamApi {
  status(): Promise<StatusResponse>
  setup(): Promise<SetupResponse>
  createSession(agent: string): Promise<CreateSessionResponse>
  sendMessage(sessionId: string, text: string): Promise<OkResponse>
  events(sessionId: string, after?: string | null): Promise<EventsResponse>
  confirm(sessionId: string, toolUseId: string, decision: ConfirmDecision): Promise<OkResponse>
  interrupt(sessionId: string): Promise<OkResponse>
  branches(): Promise<BranchesResponse>
  publish(branch: string): Promise<PublishResponse>
}

export function createTeamApi(getPasscode: () => string, fetchImpl: FetchLike = (i, init) => fetch(i, init)): TeamApi {
  async function call<T>(method: 'GET' | 'POST', path: string, body?: unknown): Promise<T> {
    const headers: Record<string, string> = { 'x-team-passcode': getPasscode(), accept: 'application/json' }
    if (body !== undefined) headers['content-type'] = 'application/json'
    let res: Response
    try {
      res = await fetchImpl(`${TEAM_API_BASE}${path}`, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) })
    } catch {
      throw new TeamApiError(NETWORK_MESSAGE, 0)
    }
    if (res.status === 401) throw new TeamAuthError()
    let data: unknown = null
    try {
      data = await res.json()
    } catch {
      data = null
    }
    if (!res.ok) throw new TeamApiError(safeServerMessage(data) ?? friendlyForStatus(res.status), res.status)
    if (data === null || typeof data !== 'object') throw new TeamApiError('The team service sent an unexpected reply.', res.status)
    return data as T
  }
  const enc = encodeURIComponent
  return {
    status: () => call('GET', '/status'),
    setup: () => call('POST', '/setup'),
    createSession: (agent) => call('POST', '/sessions', { agent }),
    sendMessage: (id, text) => call('POST', `/sessions/${enc(id)}/messages`, { text }),
    events: (id, after) => call('GET', `/sessions/${enc(id)}/events${after ? `?after=${enc(after)}` : ''}`),
    confirm: (id, toolUseId, decision) => call('POST', `/sessions/${enc(id)}/confirm`, { toolUseId, decision }),
    interrupt: (id) => call('POST', `/sessions/${enc(id)}/interrupt`),
    branches: () => call('GET', '/branches'),
    publish: (branch) => call('POST', '/publish', { branch }),
  }
}
