// Shared types for the Team Console API. Contract: docs/architecture/team-console.md

/** One agent definition, generated from .claude/agents/<slug>.md at build time. */
export interface AgentDefinition {
  slug: string
  /** Persona name from the "# You are <Persona>" heading, e.g. "Ace", "Nova". */
  persona: string
  /** Rest of that heading, e.g. "Frontend developer". */
  title: string
  /** Frontmatter description (the role description the coordinator reads). */
  description: string
  color: string
  /** File body after the frontmatter: the system prompt (rules are appended at setup). */
  system: string
}

export interface AgentInfo {
  slug: string
  persona: string
  title: string
  color: string
  agentId?: string
}

export type TeamEventKind =
  | 'user'
  | 'agent_text'
  | 'tool'
  | 'tool_result'
  | 'thread'
  | 'status'
  | 'confirm_request'
  | 'error'

export interface TeamEvent {
  id: string
  createdAt: string
  kind: TeamEventKind
  agent?: string
  text?: string
  detail?: string
  toolUseId?: string
}

export type TeamSessionStatus = 'running' | 'idle' | 'requires_action' | 'terminated' | 'budget_reached'

/** What setup stores in the Blobs store "team" under key "ids.json". */
export interface TeamIds {
  schemaVersion: 1
  environmentId?: string
  environmentHash?: string
  agents: Record<string, StoredAgent>
  updatedAt?: string
}

export interface StoredAgent {
  id: string
  version: number
  /** Hash of the agent's own definition (prompt, model, tools). */
  defHash: string
  /** Ace only: the roster it was saved with ("id@version,..."), so specialist updates re-pin it. */
  rosterKey?: string
}
