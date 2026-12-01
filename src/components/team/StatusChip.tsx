import { cn } from '@/lib/utils'
import { useReducedMotion } from '@/ui/hooks/useReducedMotion'
import { STATUS_LABEL } from '@/ui/team/grouping'
import type { SessionStatus } from '@/ui/team/types'

const TONE: Record<SessionStatus, string> = {
  running: 'bg-info-soft text-info',
  requires_action: 'bg-accent-soft text-fg',
  idle: 'bg-border-subtle text-fg-muted',
  budget_reached: 'bg-accent-soft text-warning',
  terminated: 'bg-border-subtle text-fg-muted',
}
const DOT: Record<SessionStatus, string> = {
  running: 'bg-info',
  requires_action: 'bg-accent',
  idle: 'bg-fg-subtle',
  budget_reached: 'bg-warning',
  terminated: 'bg-fg-subtle',
}

/** Working… / Waiting for you / Idle / Budget reached. Text carries the meaning; the dot is decoration. */
export function StatusChip({ status }: { status: SessionStatus }) {
  const reduced = useReducedMotion()
  return (
    <span className={cn('inline-flex h-7 shrink-0 items-center gap-1.5 rounded-full px-2.5 text-footnote font-semibold', TONE[status])} data-testid="team-status">
      <span aria-hidden className={cn('size-2 rounded-full', DOT[status], status === 'running' && !reduced && 'animate-pulse')} />
      {STATUS_LABEL[status]}
    </span>
  )
}
