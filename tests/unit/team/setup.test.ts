// @vitest-environment node
import { describe, expect, it } from 'vitest'
import { getDefinitions, ORCHESTRATOR_SLUG, REMOTE_WORKSPACE_RULES } from '../../../netlify/functions/_lib/agents.ts'
import { isSetupComplete, isSetupOutdated, runSetup } from '../../../netlify/functions/_lib/setup.ts'
import { IDS_KEY } from '../../../netlify/functions/_lib/store.ts'
import type { AgentDefinition, TeamIds } from '../../../netlify/functions/_lib/types.ts'
import { memoryStore, mockApi } from './server-mocks.ts'

const defs = getDefinitions()
const now = () => new Date('2026-12-01T15:30:00Z')

describe('runSetup (idempotent create-or-update)', () => {
  it('first run creates the environment, the 10 specialists, then Ace with the roster', async () => {
    const { asApi, state, api } = mockApi()
    const store = memoryStore()
    const report = await runSetup(asApi, store, defs, now)

    expect(state.calls[0]).toBe('env.create')
    expect(state.calls.filter((c) => c.startsWith('agent.create'))).toHaveLength(11)
    expect(state.calls.at(-1)).toBe('agent.create:Ace') // Ace last, after every specialist
    expect(report.created).toContain('environment')

    const ace = state.agents.find((a) => a.name === 'Ace')!
    const multi = ace.params.multiagent as {
      type: string
      subagents: { type: string; predefined_agents: Array<{ type: string; id?: string; version?: number }>; inline_agents: { type: string } }
      workflows: { type: string }
    }
    expect(multi.type).toBe('multiagent_20261001')
    expect(multi.subagents.type).toBe('enabled')
    expect(multi.subagents.inline_agents).toEqual({ type: 'disabled' })
    expect(multi.workflows).toEqual({ type: 'enabled' })
    const roster = multi.subagents.predefined_agents
    expect(roster).toHaveLength(11)
    expect(roster.at(-1)).toEqual({ type: 'self' })
    const specialistIds = state.agents.filter((a) => a.name !== 'Ace').map((a) => a.id).sort()
    expect(roster.slice(0, 10).map((r) => r.id).sort()).toEqual(specialistIds)

    // Every agent: persona name, opus 5.5, auto toolset with web tools off, rules appended.
    for (const a of state.agents) {
      expect(a.params.model).toBe('claude-opus-5-5')
      expect(a.params.system as string).toContain(REMOTE_WORKSPACE_RULES)
      expect(a.params.tools).toEqual([
        {
          type: 'agent_toolset_20260401',
          default_config: { enabled: true, permission_policy: { type: 'auto' } },
          configs: [
            { name: 'web_fetch', enabled: false },
            { name: 'web_search', enabled: false },
          ],
        },
      ])
      expect(a.metadata.app).toBe('blackjack21-team')
    }
    expect(state.agents.map((a) => a.name).sort()).toEqual(defs.map((d) => d.persona).sort())

    const ids = (await store.getJSON<TeamIds>(IDS_KEY))!
    expect(ids.environmentId).toBe('env_1')
    expect(Object.keys(ids.agents)).toHaveLength(11)
    expect(isSetupComplete(ids, defs)).toBe(true)
    expect(isSetupOutdated(ids, defs)).toBe(false)
    expect(api.agents.list).toHaveBeenCalledTimes(1) // looked once for agents to adopt, found none
  })

  it('second run with no changes creates and updates nothing', async () => {
    const { asApi, state } = mockApi()
    const store = memoryStore()
    await runSetup(asApi, store, defs, now)
    state.calls.length = 0
    const report = await runSetup(asApi, store, defs, now)
    expect(state.calls).toEqual([])
    expect(report.created).toEqual([])
    expect(report.updated).toEqual([])
    expect(report.unchanged).toHaveLength(12) // environment + 11 agents
    expect(state.agents).toHaveLength(11)
  })

  it('a changed specialist is updated in place and Ace is re-pinned to its new version', async () => {
    const { asApi, state } = mockApi()
    const store = memoryStore()
    await runSetup(asApi, store, defs, now)
    state.calls.length = 0

    const edited: AgentDefinition[] = defs.map((d) => (d.slug === 'frontend-developer' ? { ...d, system: `${d.system}\nNew rule.` } : d))
    const before = (await store.getJSON<TeamIds>(IDS_KEY))!
    expect(isSetupOutdated(before, edited)).toBe(true)

    await runSetup(asApi, store, edited, now)
    expect(state.calls.sort()).toEqual(['agent.update:Ace', 'agent.update:Nova'])
    expect(state.agents).toHaveLength(11) // no duplicates

    const ids = (await store.getJSON<TeamIds>(IDS_KEY))!
    const nova = ids.agents['frontend-developer']
    expect(nova.version).toBe(2)
    const ace = state.agents.find((a) => a.name === 'Ace')!
    const roster = (ace.params.multiagent as { subagents: { predefined_agents: Array<{ id?: string; version?: number }> } }).subagents.predefined_agents
    expect(roster.find((r) => r.id === nova.id)?.version).toBe(2)
  })

  it('re-adopts existing agents by metadata when ids.json was lost (no duplicates)', async () => {
    const { asApi, state } = mockApi()
    await runSetup(asApi, memoryStore(), defs, now)
    state.calls.length = 0

    const freshStore = memoryStore() // Blobs wiped
    await runSetup(asApi, freshStore, defs, now)
    expect(state.calls.filter((c) => c.includes('create'))).toEqual([])
    expect(state.calls).toContain('env.update')
    expect(state.agents).toHaveLength(11)
    const ids = (await freshStore.getJSON<TeamIds>(IDS_KEY))!
    expect(isSetupComplete(ids, defs)).toBe(true)
  })

  it('creates a replacement when a stored agent no longer exists', async () => {
    const { asApi, state } = mockApi()
    const store = memoryStore()
    await runSetup(asApi, store, defs, now)
    const ids = (await store.getJSON<TeamIds>(IDS_KEY))!
    ids.agents['qa-verification'] = { ...ids.agents['qa-verification'], id: 'agent_gone', defHash: 'stale' }
    await store.setJSON(IDS_KEY, ids)
    state.calls.length = 0

    await runSetup(asApi, store, defs, now)
    expect(state.calls).toContain('agent.create:Vera')
    expect(state.calls).toContain('agent.update:Ace')
  })

  it('keeps successful specialists when one fails, then reports the failure', async () => {
    const { asApi, api, state } = mockApi()
    const store = memoryStore()
    const original = api.agents.create.getMockImplementation()!
    api.agents.create.mockImplementation(async (p: Record<string, unknown>) => {
      if (p.name === 'Kai') throw Object.assign(new Error('boom'), { status: 500 })
      return original(p)
    })
    await expect(runSetup(asApi, store, defs, now)).rejects.toThrow('boom')
    const ids = (await store.getJSON<TeamIds>(IDS_KEY))!
    expect(Object.keys(ids.agents)).toHaveLength(9)
    expect(ids.agents[ORCHESTRATOR_SLUG]).toBeUndefined()

    api.agents.create.mockImplementation(original)
    state.calls.length = 0
    await runSetup(asApi, store, defs, now)
    expect(state.calls.filter((c) => c.startsWith('agent.create')).sort()).toEqual(['agent.create:Ace', 'agent.create:Kai'])
  })
})
