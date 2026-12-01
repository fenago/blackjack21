import * as ProgressPrimitive from '@radix-ui/react-progress'
import type { ComponentProps } from 'react'
import { cn } from '@/lib/utils'

/** Progress bar (MV-08). The fill transition is a CSS transform that collapses under reduced motion. */
export function Progress({ className, value, ...props }: ComponentProps<typeof ProgressPrimitive.Root>) {
  const v = Math.max(0, Math.min(100, value ?? 0))
  return (
    <ProgressPrimitive.Root
      value={v}
      className={cn('relative h-2 w-full overflow-hidden rounded-full bg-border-subtle', className)}
      {...props}
    >
      <ProgressPrimitive.Indicator
        className="h-full w-full bg-accent transition-transform duration-(--motion-dur-base) ease-standard"
        style={{ transform: `translateX(-${100 - v}%)` }}
      />
    </ProgressPrimitive.Root>
  )
}
