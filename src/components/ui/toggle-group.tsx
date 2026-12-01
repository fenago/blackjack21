import * as ToggleGroupPrimitive from '@radix-ui/react-toggle-group'
import type { ComponentProps } from 'react'
import { cn } from '@/lib/utils'

/** Segmented control (single select). Selected = accent-soft fill + 600 weight + check (not colour alone). */
export function ToggleGroup({ className, ...props }: ComponentProps<typeof ToggleGroupPrimitive.Root>) {
  return (
    <ToggleGroupPrimitive.Root
      className={cn('inline-flex min-h-10 flex-wrap items-center gap-1 rounded-full border border-glass-border bg-glass-1 p-1', className)}
      {...props}
    />
  )
}

export function ToggleGroupItem({ className, children, ...props }: ComponentProps<typeof ToggleGroupPrimitive.Item>) {
  return (
    <ToggleGroupPrimitive.Item
      className={cn(
        'group inline-flex min-h-9 items-center justify-center gap-1 rounded-full px-3 text-callout font-normal text-fg-muted',
        'transition-colors duration-(--motion-dur-fast) hover:text-fg',
        'data-[state=on]:bg-accent-soft data-[state=on]:font-semibold data-[state=on]:text-fg',
        'disabled:opacity-45',
        className,
      )}
      {...props}
    >
      <svg aria-hidden viewBox="0 0 16 16" className="hidden size-3.5 group-data-[state=on]:block" fill="none" stroke="currentColor" strokeWidth="2">
        <path d="M3 8.5l3 3 7-7" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      {children}
    </ToggleGroupPrimitive.Item>
  )
}
