import { Users } from 'lucide-react'
import { cn } from '@/lib/utils'
import { ORCHESTRATOR_SLUG, personaColor } from '@/ui/team/agents'
import type { AgentInfo } from '@/ui/team/types'
import { PersonaDot } from './PersonaDot'

/**
 * Agent picker. Ace first and highlighted ("Talks to the whole team"), then the specialists (1:1).
 * `active` agents show aria-current; agents with an open conversation get a small "open" marker.
 */
export function AgentRail({
  agents,
  activeSlug,
  openSlugs,
  onSelect,
}: {
  agents: AgentInfo[]
  activeSlug: string
  openSlugs: ReadonlySet<string>
  onSelect: (slug: string) => void
}) {
  const ace = agents.find((a) => a.slug === ORCHESTRATOR_SLUG)
  const specialists = agents.filter((a) => a.slug !== ORCHESTRATOR_SLUG)
  return (
    <nav aria-label="Agents" className="flex min-h-0 flex-col gap-3" data-testid="agent-rail">
      {ace && (
        <button
          type="button"
          onClick={() => onSelect(ace.slug)}
          aria-current={activeSlug === ace.slug ? 'true' : undefined}
          className={cn(
            'flex w-full items-center gap-3 rounded-md border p-3 text-left transition-colors duration-(--motion-dur-fast)',
            activeSlug === ace.slug ? 'border-accent bg-accent-soft' : 'border-glass-border hover:bg-border-subtle',
          )}
        >
          <span className="grid size-10 shrink-0 place-items-center rounded-full bg-accent-soft text-accent">
            <Users aria-hidden className="size-5" />
          </span>
          <span className="flex min-w-0 flex-1 flex-col">
            <span className="flex items-center gap-2 text-headline">
              <PersonaDot color={personaColor(ace.color)} />
              {ace.persona}
              {openSlugs.has(ace.slug) && <span className="text-footnote font-normal text-fg-muted">· open</span>}
            </span>
            <span className="text-callout font-semibold text-accent">Talks to the whole team</span>
            <span className="truncate text-footnote text-fg-muted">{ace.title}</span>
          </span>
        </button>
      )}
      <h2 className="px-1 text-footnote font-semibold tracking-wide text-fg-muted uppercase">Specialists, one to one</h2>
      <ul className="-mx-1 flex min-h-0 flex-col gap-0.5 overflow-y-auto px-1 pb-1">
        {specialists.map((a) => {
          const active = a.slug === activeSlug
          return (
            <li key={a.slug}>
              <button
                type="button"
                onClick={() => onSelect(a.slug)}
                aria-current={active ? 'true' : undefined}
                className={cn(
                  'flex min-h-11 w-full items-center gap-3 rounded-md px-2.5 py-2 text-left transition-colors duration-(--motion-dur-fast)',
                  active ? 'bg-accent-soft' : 'hover:bg-border-subtle',
                )}
              >
                <PersonaDot color={personaColor(a.color)} />
                <span className="flex min-w-0 flex-1 flex-col">
                  <span className={cn('text-body leading-tight', active && 'font-semibold')}>
                    {a.persona}
                    {openSlugs.has(a.slug) && <span className="text-footnote font-normal text-fg-muted"> · open</span>}
                  </span>
                  <span className="truncate text-footnote text-fg-muted">{a.title}</span>
                </span>
                <span className="shrink-0 rounded-full border border-border-subtle px-1.5 text-footnote text-fg-muted" aria-hidden>
                  1:1
                </span>
                <span className="sr-only">, one to one</span>
              </button>
            </li>
          )
        })}
      </ul>
    </nav>
  )
}
