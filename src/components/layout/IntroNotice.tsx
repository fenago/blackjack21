import { Info } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { hasKey, STORAGE_KEYS, writeJson } from '@/ui/lib/storage'

/**
 * First-visit intro (OPS-01.2): learning tool, play chips only, no gambling advice. Dismissible, never blocking.
 * Rendered as an overlay (absolute, no layout height) so it never shrinks the table (QA F1, 2026-12-01);
 * it collapses for good once the first hand is dealt (`collapse`).
 */
export function IntroNotice({ collapse = false, className }: { collapse?: boolean; className?: string }) {
  const [open, setOpen] = useState(() => !hasKey(STORAGE_KEYS.intro))
  const dismiss = () => {
    writeJson(STORAGE_KEYS.intro, true)
    setOpen(false)
  }
  // First deal: latch closed (render-phase state adjustment, no effect cascade) and persist "seen".
  if (collapse && open) setOpen(false)
  useEffect(() => {
    if (collapse) writeJson(STORAGE_KEYS.intro, true)
  }, [collapse])
  if (!open || collapse) return null
  return (
    <aside
      aria-label="About this app"
      className={cn('glass-2 flex w-full max-w-[720px] items-start gap-3 p-3 shadow-glass', className)}
      data-testid="intro"
    >
      <Info aria-hidden className="mt-0.5 size-5 shrink-0 text-info" />
      <p className="flex-1 text-callout font-normal">
        Welcome to Blackjack21, a place to learn blackjack strategy. You play with practice chips only, and nothing here is gambling advice.
      </p>
      <Button variant="ghost" size="sm" onClick={dismiss}>
        Got it
      </Button>
    </aside>
  )
}
