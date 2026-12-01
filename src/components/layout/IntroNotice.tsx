import { Info } from 'lucide-react'
import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { hasKey, STORAGE_KEYS, writeJson } from '@/ui/lib/storage'

/** First-visit intro (OPS-01.2): learning tool, play chips only, no gambling advice. Dismissible, never blocking. */
export function IntroNotice() {
  const [open, setOpen] = useState(() => !hasKey(STORAGE_KEYS.intro))
  if (!open) return null
  return (
    <aside aria-label="About this app" className="glass-1 glass-flat mx-auto flex w-full max-w-[720px] items-start gap-3 p-3" data-testid="intro">
      <Info aria-hidden className="mt-0.5 size-5 shrink-0 text-info" />
      <p className="flex-1 text-callout font-normal">
        Welcome to Blackjack21, a place to learn blackjack strategy. You play with practice chips only, and nothing here is gambling advice.
      </p>
      <Button
        variant="ghost"
        size="sm"
        onClick={() => {
          writeJson(STORAGE_KEYS.intro, true)
          setOpen(false)
        }}
      >
        Got it
      </Button>
    </aside>
  )
}
