import type { AgentInfo } from './types'

/**
 * Display fallback for the roster (from .claude/agents/*.md). The live list comes from
 * GET /api/team/status; this is used before it loads, or when it returns no agents.
 */
export const ORCHESTRATOR_SLUG = 'orchestrator'

export const FALLBACK_AGENTS: AgentInfo[] = [
  { slug: 'orchestrator', persona: 'Ace', title: 'Orchestrator', color: 'purple' },
  { slug: 'meta-agent', persona: 'Quill', title: 'Meta agent (agents and skills)', color: 'pink' },
  { slug: 'product-owner', persona: 'Morgan', title: 'Product owner', color: 'yellow' },
  { slug: 'blackjack-strategist', persona: 'Vance', title: 'Blackjack strategist', color: 'green' },
  { slug: 'ux-cx-designer', persona: 'Juni', title: 'UX and CX designer', color: 'cyan' },
  { slug: 'ui-designer', persona: 'Lumen', title: 'UI designer', color: 'blue' },
  { slug: 'solution-architect', persona: 'Kai', title: 'Solution architect', color: 'orange' },
  { slug: 'game-engine-developer', persona: 'Dex', title: 'Game engine developer', color: 'red' },
  { slug: 'frontend-developer', persona: 'Nova', title: 'Frontend developer', color: 'pink' },
  { slug: 'netlify-engineer', persona: 'Harbor', title: 'Netlify engineer', color: 'cyan' },
  { slug: 'qa-verification', persona: 'Vera', title: 'QA and verification', color: 'green' },
]

/** Ace first, then the specialists in the fallback order (unknown slugs last, alphabetically). */
export function orderAgents(list: AgentInfo[] | undefined): AgentInfo[] {
  const agents = list && list.length > 0 ? list : FALLBACK_AGENTS
  const rank = (slug: string) => {
    const i = FALLBACK_AGENTS.findIndex((a) => a.slug === slug)
    return i === -1 ? FALLBACK_AGENTS.length : i
  }
  return [...agents].sort((a, b) => rank(a.slug) - rank(b.slug) || a.persona.localeCompare(b.persona))
}

const NAMED = new Set(['purple', 'pink', 'yellow', 'green', 'cyan', 'blue', 'orange', 'red'])

/**
 * CSS colour for a persona. Named colours map to tokens (index.css `--persona-*`); a strict hex
 * from the API is passed through; anything else gets the neutral token.
 */
export function personaColor(color: string | undefined): string {
  const c = (color ?? '').trim().toLowerCase()
  if (NAMED.has(c)) return `var(--persona-${c})`
  if (/^#[0-9a-f]{3}([0-9a-f]{3})?$/.test(c)) return c
  return 'var(--persona-neutral)'
}

/** Persona name -> colour, for event rows that only carry `agent: 'Nova'`. */
export function colorForPersona(agents: AgentInfo[], persona: string | undefined): string {
  const hit = persona ? (agents.find((a) => a.persona.toLowerCase() === persona.toLowerCase()) ?? FALLBACK_AGENTS.find((a) => a.persona.toLowerCase() === persona.toLowerCase())) : undefined
  return personaColor(hit?.color)
}
