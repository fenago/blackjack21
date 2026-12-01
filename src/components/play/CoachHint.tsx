import { AnimatePresence, motion } from 'motion/react'
import { Lightbulb, X } from 'lucide-react'
import { useEffect } from 'react'
import { useGame } from '@/ui/hooks/useGame'
import { useReducedMotion } from '@/ui/hooks/useReducedMotion'
import { variants } from '@/ui/motion'

/** Coach mistake flag (MI-07 / MV-07). Anchored above the action bar, never over the focused button. Esc closes. */
export function CoachHint() {
  const { hint, dismissHint } = useGame()
  const reduced = useReducedMotion()
  useEffect(() => {
    if (!hint) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !document.querySelector('[role="dialog"]')) dismissHint()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [hint, dismissHint])
  const v = reduced ? variants.fadeReduced : variants.hint
  return (
    <AnimatePresence>
      {hint && (
        <motion.div
          key={hint.id}
          variants={v}
          initial="hidden"
          animate="shown"
          exit="exit"
          data-testid="coach-hint"
          className="glass-3 flex max-w-[360px] items-start gap-3 rounded-lg px-4 py-3"
        >
          <span className="grid size-8 shrink-0 place-items-center rounded-full bg-info-soft text-info">
            <Lightbulb aria-hidden className="size-5" />
          </span>
          <div className="flex flex-col gap-0.5">
            <p className="text-body font-semibold">{hint.text}</p>
            <p className="text-callout font-normal text-fg-muted">{hint.reason}</p>
          </div>
          <button type="button" onClick={dismissHint} className="-mt-1 -mr-2 grid size-8 shrink-0 place-items-center rounded-md hover:bg-border-subtle" aria-label="Dismiss coach hint">
            <X aria-hidden className="size-4" />
          </button>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
