// Agent definitions (bundled at build time) and the Managed Agents parameters built from them.
import { createHash } from 'node:crypto'
import { AGENT_DEFINITIONS } from './agent-definitions.generated.ts'
import { MODEL, METADATA_APP } from './config.ts'
import type { AgentDefinition, AgentInfo, TeamIds } from './types.ts'

export const ORCHESTRATOR_SLUG = 'orchestrator'

/** Appended to every agent's system prompt. Source: docs/architecture/team-console.md. */
export const REMOTE_WORKSPACE_RULES = `## Remote workspace rules
- The repo is at \`/workspace/blackjack21\`. Run \`npm ci\` once before building or testing.
- Never push to \`main\`. Work on the session branch named in the first message (\`agent/<yyyymmdd-hhmm>-<slug>\`): create it if missing, commit with clear messages, and \`git push -u origin <branch>\`.
- Before pushing, run \`npm run typecheck\`, \`npm test\` and \`npm run build\`. Report failures honestly.
- When done, reply with: what changed, the branch name, and how Dr. Lee can see it (a Deploy Preview appears on Netlify for the branch).
- Educational use only; no real-money gambling advice.`

/**
 * Ace only. In Managed Agents the coordinator delegates with its multiagent tools rather than
 * Claude Code's Agent tool, and the docs require a line saying when to start a workflow run.
 */
export const COORDINATOR_RULES = `## Delegating in the remote workspace
- Your specialists are on your roster under their persona names (Quill, Morgan, Vance, Juni, Lumen, Kai, Dex, Nova, Harbor, Vera). Use your delegation tools to hand each one a self-contained task: the paths, the session branch, the constraints and the report you want back. They share the workspace files but not your conversation.
- Do small tasks yourself. Delegate when a task belongs to a specialist's lane, and run independent tasks in parallel.
- Start a workflow run only when a task splits into many similar independent pieces (for example reviewing every file in a folder or checking every chart); never for a single change.
- You own the final summary to Dr. Lee and the push to the session branch.`

export function getDefinitions(): readonly AgentDefinition[] {
  return AGENT_DEFINITIONS
}

/** Ace first, then the specialists in file order. */
export function orderedDefinitions(defs: readonly AgentDefinition[] = AGENT_DEFINITIONS): AgentDefinition[] {
  const ace = defs.filter((d) => d.slug === ORCHESTRATOR_SLUG)
  return [...ace, ...defs.filter((d) => d.slug !== ORCHESTRATOR_SLUG)]
}

export function findDefinition(slug: unknown, defs: readonly AgentDefinition[] = AGENT_DEFINITIONS) {
  return typeof slug === 'string' ? defs.find((d) => d.slug === slug) : undefined
}

export function systemPromptFor(def: AgentDefinition): string {
  const parts = [def.system.trim(), REMOTE_WORKSPACE_RULES]
  if (def.slug === ORCHESTRATOR_SLUG) parts.push(COORDINATOR_RULES)
  return parts.join('\n\n')
}

export const AGENT_TOOLS = [
  {
    type: 'agent_toolset_20260401' as const,
    default_config: { enabled: true, permission_policy: { type: 'auto' as const } },
    configs: [
      { name: 'web_fetch' as const, enabled: false },
      { name: 'web_search' as const, enabled: false },
    ],
  },
]

/** Create/update params shared by every agent (the roster is added for Ace). */
export function baseAgentParams(def: AgentDefinition) {
  return {
    name: def.persona,
    description: def.description.slice(0, 2048),
    model: MODEL,
    system: systemPromptFor(def),
    tools: AGENT_TOOLS,
    metadata: { app: METADATA_APP, slug: def.slug },
  }
}

export function sha256(value: unknown): string {
  return createHash('sha256').update(JSON.stringify(value)).digest('hex').slice(0, 32)
}

/** Hash of everything that defines the agent itself (not the roster). */
export function defHash(def: AgentDefinition): string {
  return sha256(baseAgentParams(def))
}

export function agentInfos(ids?: TeamIds, defs: readonly AgentDefinition[] = AGENT_DEFINITIONS): AgentInfo[] {
  return orderedDefinitions(defs).map((d) => ({
    slug: d.slug,
    persona: d.persona,
    title: d.title,
    color: d.color,
    ...(ids?.agents[d.slug]?.id ? { agentId: ids.agents[d.slug].id } : {}),
  }))
}

/** agentId -> persona, for labelling threads. */
export function personaByAgentId(ids: TeamIds, defs: readonly AgentDefinition[] = AGENT_DEFINITIONS): Map<string, string> {
  const map = new Map<string, string>()
  for (const d of defs) {
    const id = ids.agents[d.slug]?.id
    if (id) map.set(id, d.persona)
  }
  return map
}
