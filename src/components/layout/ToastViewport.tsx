import { AnimatePresence, motion } from 'motion/react'
import { CircleCheck, Info, TriangleAlert, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { useReducedMotion } from '@/ui/hooks/useReducedMotion'
import { useToasts } from '@/ui/hooks/useToasts'
import { variants } from '@/ui/motion'

/** One toast at a time, top centre under the nav (MV-10). Already announced when raised. */
export function ToastViewport() {
  const { current, dismiss } = useToasts()
  const reduced = useReducedMotion()
  const v = reduced ? variants.fadeReduced : variants.toast
  const Icon = current?.tone === 'warning' ? TriangleAlert : current?.tone === 'success' ? CircleCheck : Info
  return (
    <div className="pointer-events-none fixed inset-x-0 top-16 z-40 flex justify-center px-4 md:top-[72px]">
      <AnimatePresence>
        {current && (
          <motion.div
            key={current.id}
            variants={v}
            initial="hidden"
            animate="shown"
            exit="exit"
            data-testid="toast"
            className="glass-3 pointer-events-auto flex w-full max-w-[420px] items-start gap-3 rounded-lg px-4 py-3"
          >
            <Icon aria-hidden className={cn('mt-0.5 size-5 shrink-0', current.tone === 'warning' ? 'text-warning' : current.tone === 'success' ? 'text-success' : 'text-info')} />
            <div className="flex flex-1 flex-col">
              <p className="text-body font-semibold">{current.title}</p>
              {current.body && <p className="text-callout font-normal text-fg-muted">{current.body}</p>}
              {current.action && (
                <Button variant="ghost" size="sm" className="mt-1 self-start" onClick={current.action.onClick}>
                  {current.action.label}
                </Button>
              )}
            </div>
            <button type="button" onClick={dismiss} className="-mt-1 -mr-2 grid size-8 place-items-center rounded-md hover:bg-border-subtle" aria-label="Dismiss notice">
              <X aria-hidden className="size-4" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
