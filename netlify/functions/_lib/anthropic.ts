// Anthropic client for Claude Managed Agents (beta). The SDK sends the
// managed-agents beta header itself on client.beta.{agents,sessions,environments}.
// The narrow ManagedAgentsApi interface is what the handlers use, so tests can mock it.
import Anthropic from '@anthropic-ai/sdk'
import type {
  AgentCreateParams,
  AgentUpdateParams,
  BetaManagedAgentsAgent,
} from '@anthropic-ai/sdk/resources/beta/agents/agents'
import type {
  BetaEnvironment,
  EnvironmentCreateParams,
  EnvironmentUpdateParams,
} from '@anthropic-ai/sdk/resources/beta/environments/environments'
import type {
  BetaManagedAgentsSession,
  SessionCreateParams,
} from '@anthropic-ai/sdk/resources/beta/sessions/sessions'
import type {
  BetaManagedAgentsSessionEvent,
  EventListParams,
  EventSendParams,
} from '@anthropic-ai/sdk/resources/beta/sessions/events'
import type { BetaManagedAgentsSessionThread } from '@anthropic-ai/sdk/resources/beta/sessions/threads/threads'

export type SessionEvent = BetaManagedAgentsSessionEvent
export type SessionThread = BetaManagedAgentsSessionThread
export type Session = BetaManagedAgentsSession
export type ManagedAgent = BetaManagedAgentsAgent
export type Environment = BetaEnvironment

/** The subset of client.beta the Team Console uses. Real client: anthropic.beta. */
export interface ManagedAgentsApi {
  environments: {
    create(params: EnvironmentCreateParams): PromiseLike<Environment>
    update(id: string, params: EnvironmentUpdateParams): PromiseLike<Environment>
    list(params?: { include_archived?: boolean }): AsyncIterable<Environment>
  }
  agents: {
    create(params: AgentCreateParams): PromiseLike<ManagedAgent>
    update(id: string, params: AgentUpdateParams): PromiseLike<ManagedAgent>
    list(params?: { include_archived?: boolean }): AsyncIterable<ManagedAgent>
  }
  sessions: {
    create(params: SessionCreateParams): PromiseLike<Session>
    retrieve(id: string): PromiseLike<Session>
    events: {
      list(sessionId: string, params?: EventListParams): AsyncIterable<SessionEvent>
      send(sessionId: string, params: EventSendParams): PromiseLike<unknown>
    }
    threads: {
      list(sessionId: string): AsyncIterable<SessionThread>
      events: {
        list(threadId: string, params: { session_id: string }): AsyncIterable<SessionEvent>
      }
    }
  }
}

export function createManagedAgentsApi(apiKey: string, opts: { timeoutMs?: number } = {}): ManagedAgentsApi {
  const client = new Anthropic({ apiKey, timeout: opts.timeoutMs ?? 25_000, maxRetries: 2 })
  return client.beta
}

export async function collect<T>(iter: AsyncIterable<T>, max = 10_000): Promise<T[]> {
  const out: T[] = []
  for await (const item of iter) {
    out.push(item)
    if (out.length >= max) break
  }
  return out
}

export function isApiError(err: unknown): err is { status: number; message: string; error?: unknown } {
  return err instanceof Anthropic.APIError && typeof err.status === 'number'
}

/** The API's own error message (from the JSON body) when present, else the SDK message. */
export function apiErrorMessage(err: { message: string; error?: unknown }): string {
  const body = err.error as { error?: { message?: unknown }; message?: unknown } | undefined
  const inner = body?.error?.message ?? body?.message
  return typeof inner === 'string' && inner ? inner : err.message
}

/** Duck-typed so tests can throw a plain {status: 404}. */
export function isNotFound(err: unknown): boolean {
  return typeof err === 'object' && err !== null && (err as { status?: unknown }).status === 404
}
