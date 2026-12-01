// Idempotent create-or-update of the environment and the 11 agents.
// Order: environment, then the 10 specialists, then Ace with the roster (specialist IDs + self).
// IDs and definition hashes are stored in Blobs ("team" / "ids.json"); a re-run only
// updates what changed. If ids.json is lost, agents are re-adopted by metadata
// {app: "blackjack21-team", slug} instead of being duplicated.
import type { EnvironmentCreateParams } from '@anthropic-ai/sdk/resources/beta/environments/environments'
import { collect, isNotFound, type ManagedAgent, type ManagedAgentsApi } from './anthropic.ts'
import { ENVIRONMENT_NAME, METADATA_APP } from './config.ts'
import { baseAgentParams, defHash, ORCHESTRATOR_SLUG, sha256 } from './agents.ts'
import { IDS_KEY, loadIds, type KVStore } from './store.ts'
import type { AgentDefinition, StoredAgent, TeamIds } from './types.ts'

export const ENVIRONMENT_PARAMS = {
  name: ENVIRONMENT_NAME,
  description: 'Blackjack21 Team Console sandbox (cloud, limited networking, package managers allowed)',
  config: {
    type: 'cloud',
    networking: { type: 'limited', allow_package_managers: true, allow_mcp_servers: false },
  },
  metadata: { app: METADATA_APP },
} satisfies EnvironmentCreateParams

export interface SetupReport {
  ids: TeamIds
  created: string[]
  updated: string[]
  unchanged: string[]
}

export function rosterKeyOf(specialists: StoredAgent[]): string {
  return specialists.map((s) => `${s.id}@${s.version}`).join(',')
}

export function isSetupComplete(ids: TeamIds, defs: readonly AgentDefinition[]): boolean {
  return Boolean(ids.environmentId) && defs.every((d) => Boolean(ids.agents[d.slug]?.id))
}

/** True when a definition changed since the last setup (Dr. Lee should click "Set up team" again). */
export function isSetupOutdated(ids: TeamIds, defs: readonly AgentDefinition[]): boolean {
  if (ids.environmentHash !== sha256(ENVIRONMENT_PARAMS)) return true
  return defs.some((d) => ids.agents[d.slug]?.defHash !== defHash(d))
}

export async function runSetup(
  api: ManagedAgentsApi,
  store: KVStore,
  defs: readonly AgentDefinition[],
  now: () => Date = () => new Date(),
): Promise<SetupReport> {
  const ace = defs.find((d) => d.slug === ORCHESTRATOR_SLUG)
  if (!ace) throw new Error('No orchestrator agent definition found')
  const specialists = defs.filter((d) => d.slug !== ORCHESTRATOR_SLUG)

  const ids = await loadIds(store)
  const report: SetupReport = { ids, created: [], updated: [], unchanged: [] }

  // Lazily list existing agents once, only if some slug has no stored ID. Memoized as a
  // promise because the specialists sync in parallel.
  let adoptable: Promise<Map<string, ManagedAgent>> | undefined
  async function listAdoptable(): Promise<Map<string, ManagedAgent>> {
    const map = new Map<string, ManagedAgent>()
    for (const a of await collect(api.agents.list())) {
      if (a.archived_at || a.metadata?.app !== METADATA_APP || !a.metadata?.slug) continue
      const prev = map.get(a.metadata.slug)
      if (!prev || a.created_at > prev.created_at) map.set(a.metadata.slug, a)
    }
    return map
  }
  async function findExisting(slug: string): Promise<ManagedAgent | undefined> {
    adoptable ??= listAdoptable()
    return (await adoptable).get(slug)
  }

  // 1. Environment
  const envHash = sha256(ENVIRONMENT_PARAMS)
  if (!ids.environmentId) {
    const existing = (await collect(api.environments.list())).find(
      (e) => !e.archived_at && (e.metadata?.app === METADATA_APP || e.name === ENVIRONMENT_NAME),
    )
    if (existing) {
      await api.environments.update(existing.id, ENVIRONMENT_PARAMS)
      ids.environmentId = existing.id
      report.updated.push('environment')
    } else {
      const env = await api.environments.create(ENVIRONMENT_PARAMS)
      ids.environmentId = env.id
      report.created.push('environment')
    }
  } else if (ids.environmentHash !== envHash) {
    try {
      await api.environments.update(ids.environmentId, ENVIRONMENT_PARAMS)
      report.updated.push('environment')
    } catch (err) {
      if (!isNotFound(err)) throw err
      const env = await api.environments.create(ENVIRONMENT_PARAMS)
      ids.environmentId = env.id
      report.created.push('environment')
    }
  } else {
    report.unchanged.push('environment')
  }
  ids.environmentHash = envHash

  // 2. One agent: create, adopt, update or keep.
  async function sync(
    def: AgentDefinition,
    extra: Record<string, unknown> = {},
    rosterKey?: string,
  ): Promise<StoredAgent> {
    const params = { ...baseAgentParams(def), ...extra }
    const hash = defHash(def)
    const stored = ids.agents[def.slug]

    if (stored && stored.defHash === hash && stored.rosterKey === rosterKey) {
      report.unchanged.push(def.slug)
      return stored
    }
    const targetId = stored?.id ?? (await findExisting(def.slug))?.id
    if (targetId) {
      try {
        // No `version`: unconditional update. This setup loop owns these agents.
        const a = await api.agents.update(targetId, params)
        report.updated.push(def.slug)
        return { id: a.id, version: a.version, defHash: hash, ...(rosterKey ? { rosterKey } : {}) }
      } catch (err) {
        if (!isNotFound(err)) throw err
        // Stored agent vanished: fall through and create a new one.
      }
    }
    const a = await api.agents.create(params)
    report.created.push(def.slug)
    return { id: a.id, version: a.version, defHash: hash, ...(rosterKey ? { rosterKey } : {}) }
  }

  // 3. Specialists (in parallel), then Ace with the roster pinned to their current versions.
  const results = await Promise.allSettled(specialists.map((d) => sync(d)))
  const failed = results.find((r): r is PromiseRejectedResult => r.status === 'rejected')
  results.forEach((r, i) => {
    if (r.status === 'fulfilled') ids.agents[specialists[i].slug] = r.value
  })
  if (failed) {
    // Keep what succeeded so the next run doesn't redo it, then report the failure.
    ids.updatedAt = now().toISOString()
    await store.setJSON(IDS_KEY, ids)
    throw failed.reason
  }
  const synced = specialists.map((d) => ids.agents[d.slug])

  const rosterKey = rosterKeyOf(synced)
  ids.agents[ace.slug] = await sync(
    ace,
    {
      multiagent: {
        type: 'multiagent_20261001',
        subagents: {
          type: 'enabled',
          predefined_agents: [
            ...synced.map((s) => ({ type: 'agent' as const, id: s.id, version: s.version })),
            { type: 'self' as const },
          ],
          inline_agents: { type: 'disabled' },
        },
        workflows: { type: 'enabled' },
      },
    },
    rosterKey,
  )

  ids.updatedAt = now().toISOString()
  await store.setJSON(IDS_KEY, ids)
  return report
}
