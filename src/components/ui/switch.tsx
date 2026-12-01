import * as SwitchPrimitive from '@radix-ui/react-switch'
import type { ComponentProps } from 'react'
import { cn } from '@/lib/utils'

export function Switch({ className, ...props }: ComponentProps<typeof SwitchPrimitive.Root>) {
  return (
    <SwitchPrimitive.Root
      className={cn(
        'peer relative inline-flex h-7 w-12 shrink-0 items-center rounded-full border border-border-strong',
        'bg-border-subtle transition-colors duration-(--motion-dur-fast) data-[state=checked]:border-accent data-[state=checked]:bg-accent',
        'disabled:opacity-45',
        className,
      )}
      {...props}
    >
      <SwitchPrimitive.Thumb
        className={cn(
          'pointer-events-none block size-5 translate-x-1 rounded-full bg-fg shadow-button',
          'transition-transform duration-(--motion-dur-fast) ease-standard data-[state=checked]:translate-x-[22px] data-[state=checked]:bg-accent-contrast',
        )}
      />
    </SwitchPrimitive.Root>
  )
}
