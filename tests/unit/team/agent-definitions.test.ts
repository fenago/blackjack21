// @vitest-environment node
import { describe, expect, it } from 'vitest'
import { loadAgentDefinitions, parseAgentFile, renderModule } from '../../../scripts/build-team-agents.mjs'
import { getDefinitions, orderedDefinitions, systemPromptFor } from '../../../netlify/functions/_lib/agents.ts'

describe('agent definition loader', () => {
  it('parses frontmatter, persona, title and body', () => {
    const def = parseAgentFile(
      '---\nname: frontend-developer\ndescription: "Nova, the \\"frontend\\" developer."\ncolor: pink\n---\n\n# You are Nova, Frontend developer\n\nBody.\n',
    )
    expect(def).toEqual({
      slug: 'frontend-developer',
      persona: 'Nova',
      title: 'Frontend developer',
      description: 'Nova, the "frontend" developer.',
      color: 'pink',
      system: '# You are Nova, Frontend developer\n\nBody.',
    })
  })

  it('rejects files without frontmatter or persona heading', () => {
    expect(() => parseAgentFile('no frontmatter')).toThrow(/frontmatter/)
    expect(() => parseAgentFile('---\nname: x\n---\nNo heading')).toThrow(/You are/)
  })

  it('loads all 11 team agents from .claude/agents with unique personas', () => {
    const defs = loadAgentDefinitions()
    expect(defs).toHaveLength(11)
    expect(new Set(defs.map((d) => d.persona)).size).toBe(11)
    expect(defs.map((d) => d.persona).sort()).toEqual(
      ['Ace', 'Dex', 'Harbor', 'Juni', 'Kai', 'Lumen', 'Morgan', 'Nova', 'Quill', 'Vance', 'Vera'],
    )
    expect(renderModule(defs)).toContain('AGENT_DEFINITIONS')
  })

  it('bundled definitions cover the same agents, Ace first', () => {
    const bundled = orderedDefinitions(getDefinitions())
    expect(bundled[0].persona).toBe('Ace')
    expect(bundled.map((d) => d.slug).sort()).toEqual(loadAgentDefinitions().map((d) => d.slug).sort())
  })

  it('Ace gets the delegation rules; specialists do not', () => {
    const [ace, ...rest] = orderedDefinitions(getDefinitions())
    expect(systemPromptFor(ace)).toContain('workflow run')
    expect(systemPromptFor(rest[0])).not.toContain('Delegating in the remote workspace')
  })
})
