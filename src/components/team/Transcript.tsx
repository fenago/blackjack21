import { motion } from 'motion/react'
import { ChevronRight, CircleAlert, CornerDownRight, ShieldQuestion, Wrench } from 'lucide-react'
import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { useReducedMotion } from '@/ui/hooks/useReducedMotion'
import { variants } from '@/ui/motion'
import { activityLabel, type ActivityRow, type TranscriptItem } from '@/ui/team/grouping'
import type { ConfirmDecision } from '@/ui/team/types'
import { Markdown } from './Markdown'
import { PersonaDot } from './PersonaDot'

export type PendingMessage = { id: string; text: string }

function AgentBubble({ agent, text, color }: { agent?: string; text: string; color: string }) {
  return (
    <div className="flex max-w-[min(100%,720px)] flex-col gap-1">
      <span className="flex items-center gap-2 text-callout font-semibold" style={{ color } as CSSProperties}>
        <PersonaDot color={color} />
        <span className="text-fg">{agent ?? 'Agent'}</span>
      </span>
      <div
        className="glass-1 glass-flat rounded-md rounded-tl-sm border-l-[3px] px-4 py-3 text-body"
        style={{ borderLeftColor: color } as CSSProperties}
      >
        <Markdown text={text} />
      </div>
    </div>
  )
}

function UserBubble({ text, pending }: { text: string; pending?: boolean }) {
  return (
    <div className="ml-auto flex max-w-[min(90%,640px)] flex-col items-end gap-1">
      <span className="text-footnote text-fg-muted">{pending ? 'You · sending…' : 'You'}</span>
      <div className={cn('rounded-md rounded-tr-sm bg-accent-soft px-4 py-3 text-body', pending && 'opacity-70')}>
        <Markdown text={text} />
      </div>
    </div>
  )
}

function ActivityRowView({ row, colorOf }: { row: ActivityRow; colorOf: (p?: string) => string }) {
  return (
    <li className="flex flex-col gap-1 py-1">
      <span className="flex min-w-0 items-center gap-2 text-callout font-normal">
        <PersonaDot color={colorOf(row.agent)} className="size-2" />
        <span className="min-w-0 truncate" title={activityLabel(row)}>
          {activityLabel(row)}
        </span>
      </span>
      {row.detail && <pre className="md-code-block ml-4 max-h-28 overflow-auto whitespace-pre-wrap">{row.detail}</pre>}
    </li>
  )
}

function ActivityGroup({ rows, agents, live, colorOf }: { rows: ActivityRow[]; agents: string[]; live: boolean; colorOf: (p?: string) => string }) {
  const [userOpen, setUserOpen] = useState<boolean | null>(null)
  const open = userOpen ?? live
  const last = rows[rows.length - 1]
  const who = agents.length ? agents.join(', ') : 'Team'
  return (
    <div className="rounded-md border border-border-subtle" data-testid="activity-group">
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setUserOpen(!open)}
        className="flex min-h-11 w-full items-center gap-2 rounded-md px-3 py-2 text-left text-callout text-fg-muted hover:bg-border-subtle"
      >
        <ChevronRight aria-hidden className={cn('size-4 shrink-0 transition-transform duration-(--motion-dur-fast)', open && 'rotate-90')} />
        <Wrench aria-hidden className="size-4 shrink-0" />
        <span className="shrink-0 font-semibold text-fg">
          {who} · {rows.length} {rows.length === 1 ? 'action' : 'actions'}
        </span>
        {!open && last && <span className="min-w-0 truncate font-normal">— {activityLabel(last)}</span>}
      </button>
      {open && <ul className="border-t border-border-subtle px-3 py-1">{rows.map((r) => <ActivityRowView key={r.id} row={r} colorOf={colorOf} />)}</ul>}
    </div>
  )
}

function ConfirmCard({
  item,
  pending,
  decision,
  busy,
  onDecide,
}: {
  item: Extract<TranscriptItem, { type: 'confirm' }>
  pending: boolean
  decision?: ConfirmDecision
  busy: boolean
  onDecide: (d: ConfirmDecision) => void
}) {
  return (
    <section
      className={cn('glass-1 glass-flat flex max-w-[720px] flex-col gap-3 border-l-[3px] p-4', pending ? 'border-l-accent' : 'border-l-border-strong')}
      aria-label="Approval request"
      data-testid="confirm-card"
    >
      <p className="flex items-center gap-2 text-callout font-semibold">
        <ShieldQuestion aria-hidden className="size-5 text-accent" />
        {item.agent ?? 'An agent'} needs your approval
      </p>
      <Markdown text={item.text} className="text-body" />
      {item.detail && <pre className="md-code-block whitespace-pre-wrap">{item.detail}</pre>}
      {pending && !decision ? (
        <div className="flex flex-wrap gap-2">
          <Button variant="primary" size="md" disabled={busy} onClick={() => onDecide('allow')}>
            Allow
          </Button>
          <Button variant="outline" size="md" disabled={busy} onClick={() => onDecide('deny')}>
            Deny
          </Button>
        </div>
      ) : (
        <p className="text-callout text-fg-muted">{decision === 'allow' ? 'You allowed this.' : decision === 'deny' ? 'You denied this.' : 'Answered.'}</p>
      )}
    </section>
  )
}

/**
 * The conversation. Only new items (after the first load) animate in; reduced motion gets a fade.
 * Auto-scrolls to the newest item unless the reader has scrolled up.
 */
export function Transcript({
  items,
  pending,
  loaded,
  working,
  pendingConfirm,
  decisions,
  confirmBusy,
  colorOf,
  onDecide,
  empty,
}: {
  items: TranscriptItem[]
  pending: PendingMessage[]
  loaded: boolean
  working: boolean
  pendingConfirm: string | null
  decisions: ReadonlyMap<string, ConfirmDecision>
  confirmBusy: boolean
  colorOf: (persona?: string) => string
  onDecide: (toolUseId: string, d: ConfirmDecision) => void
  empty: React.ReactNode
}) {
  const reduced = useReducedMotion()
  const v = reduced ? variants.fadeReduced : variants.listItem
  const scroller = useRef<HTMLDivElement>(null)
  const pinned = useRef(true)
  // Items present at first load don't animate; later ones do. (Derived-state-in-render pattern.)
  const [initialCount, setInitialCount] = useState<number | null>(null)
  if (loaded && initialCount === null) setInitialCount(items.length)

  const total = items.length + pending.length
  useEffect(() => {
    const el = scroller.current
    if (el && pinned.current) el.scrollTop = el.scrollHeight
  }, [total, items])

  const lastActivity = items.map((i) => i.type).lastIndexOf('activity')

  return (
    <div
      ref={scroller}
      className="min-h-0 flex-1 overflow-y-auto px-3 py-4 md:px-5"
      onScroll={(e) => {
        const el = e.currentTarget
        pinned.current = el.scrollHeight - el.scrollTop - el.clientHeight < 80
      }}
      data-testid="transcript"
    >
      {total === 0 ? (
        empty
      ) : (
        <ol className="flex flex-col gap-4" aria-label="Conversation">
          {items.map((item, i) => {
            const animate = initialCount !== null && i >= initialCount
            return (
              <motion.li key={item.id} variants={v} custom={0} initial={animate ? 'hidden' : false} animate="shown" className="flex flex-col">
                {item.type === 'message' &&
                  (item.role === 'user' ? <UserBubble text={item.text} /> : <AgentBubble agent={item.agent} text={item.text} color={colorOf(item.agent)} />)}
                {item.type === 'activity' && <ActivityGroup rows={item.rows} agents={item.agents} live={working && i === lastActivity} colorOf={colorOf} />}
                {item.type === 'thread' && (
                  <p className="flex items-center gap-2 text-callout text-fg-muted" data-testid="thread-row">
                    <CornerDownRight aria-hidden className="size-4 shrink-0" />
                    <span className="min-w-0">{item.text}</span>
                  </p>
                )}
                {item.type === 'confirm' && (
                  <ConfirmCard
                    item={item}
                    pending={pendingConfirm === item.id}
                    decision={item.toolUseId ? decisions.get(item.toolUseId) : undefined}
                    busy={confirmBusy}
                    onDecide={(d) => item.toolUseId && onDecide(item.toolUseId, d)}
                  />
                )}
                {item.type === 'error' && (
                  <p role="note" className="flex items-start gap-2 rounded-md bg-border-subtle px-3 py-2 text-callout">
                    <CircleAlert aria-hidden className="mt-0.5 size-4 shrink-0 text-danger" />
                    {item.text}
                  </p>
                )}
              </motion.li>
            )
          })}
          {pending.map((p) => (
            <li key={p.id} className="flex flex-col">
              <UserBubble text={p.text} pending />
            </li>
          ))}
        </ol>
      )}
    </div>
  )
}
