// Types for scripts/build-team-agents.mjs (used by tests/unit/team).
export interface ParsedAgent {
  slug: string
  persona: string
  title: string
  description: string
  color: string
  system: string
}
export function parseAgentFile(text: string, fileName?: string): ParsedAgent
export function loadAgentDefinitions(dir?: string): ParsedAgent[]
export function renderModule(defs: ParsedAgent[]): string
