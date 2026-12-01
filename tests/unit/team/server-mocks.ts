// Test doubles for the Team Console functions: in-memory Blobs store and a mock Managed Agents API.
import { vi } from 'vitest'
import type { ManagedAgentsApi } from '../../../netlify/functions/_lib/anthropic.ts'
import type { KVStore } from '../../../netlify/functions/_lib/store.ts'

export function memoryStore(initial: Record<string, unknown> = {}): KVStore & { data: Map<string, unknown> } {
  const data = new Map<string, unknown>(Object.entries(initial).map(([k, v]) => [k, structuredClone(v)]))
  return {
    data,
    async getJSON<T>(key: string) {
      return data.has(key) ? (structuredClone(data.get(key)) as T) : null
    },
    async setJSON(key: string, value: unknown) {
      data.set(key, structuredClone(value))
    },
  }
}

export async function* iter<T>(items: T[]): AsyncGenerator<T> {
  for (const i of items) yield i
}

export interface MockState {
  agents: Array<{ id: string; version: number; name: string; metadata: Record<string, string>; archived_at: string | null; created_at: string; params: Record<string, unknown> }>
  environments: Array<{ id: string; name: string; metadata: Record<string, string>; archived_at: string | null }>
  calls: string[]
}

/** A mock API that behaves like the real one for agents/environments (create, update, list). */
export function mockApi(state: Partial<MockState> = {}) {
  const s: MockState = { agents: [], environments: [], calls: [], ...state }
  let n = s.agents.length
  const api = {
    environments: {
      create: vi.fn(async (p: { name: string; metadata?: Record<string, string> }) => {
        const env = { id: `env_${s.environments.length + 1}`, name: p.name, metadata: p.metadata ?? {}, archived_at: null }
        s.environments.push(env)
        s.calls.push('env.create')
        return env
      }),
      update: vi.fn(async (id: string) => {
        const env = s.environments.find((e) => e.id === id)
        if (!env) throw Object.assign(new Error('not found'), { status: 404 })
        s.calls.push('env.update')
        return env
      }),
      list: vi.fn(() => iter(s.environments)),
    },
    agents: {
      create: vi.fn(async (p: Record<string, unknown>) => {
        n += 1
        const a = {
          id: `agent_${n}`,
          version: 1,
          name: p.name as string,
          metadata: (p.metadata as Record<string, string>) ?? {},
          archived_at: null,
          created_at: new Date(2026, 0, 1, 0, n).toISOString(),
          params: p,
        }
        s.agents.push(a)
        s.calls.push(`agent.create:${a.name}`)
        return a
      }),
      update: vi.fn(async (id: string, p: Record<string, unknown>) => {
        const a = s.agents.find((x) => x.id === id)
        if (!a) throw Object.assign(new Error('not found'), { status: 404 })
        a.version += 1
        a.params = p
        s.calls.push(`agent.update:${a.name}`)
        return a
      }),
      list: vi.fn(() => iter(s.agents)),
    },
    sessions: {
      create: vi.fn(async (_p: unknown) => ({ id: 'sesn_test1', status: 'idle' })),
      retrieve: vi.fn(async (id: string) => ({
        id,
        status: 'idle',
        agent: { id: 'agent_ace', name: 'Ace' },
        metadata: { app: 'blackjack21-team', slug: 'orchestrator', branch: 'agent/20261201-1530-orchestrator' },
        usage: { list_cost: { amount: '125', currency: 'USD' } },
        budget: { type: 'limit', max_list_cost: { amount: '1000', currency: 'USD' } },
      })),
      events: {
        list: vi.fn((_id: string, _p?: unknown) => iter<unknown>([])),
        send: vi.fn(async (_id: string, _p: unknown) => ({})),
      },
      threads: {
        list: vi.fn((_id: string) => iter<unknown>([])),
        events: { list: vi.fn((_tid: string, _p: unknown) => iter<unknown>([])) },
      },
    },
  }
  return { api, asApi: api as unknown as ManagedAgentsApi, state: s }
}
