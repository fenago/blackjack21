import type { ComponentProps } from 'react'
import { cn } from '@/lib/utils'

/** Glass panel card. `material` picks the glass level; `flat` drops the blur (static surfaces). */
export function Card({
  className,
  material = 'glass-2',
  flat = true,
  ...props
}: ComponentProps<'div'> & { material?: 'glass-1' | 'glass-2' | 'glass-3' | 'solid'; flat?: boolean }) {
  return (
    <div
      data-slot="card"
      className={cn(material === 'solid' ? 'surface-solid' : [material, flat && 'glass-flat'], 'p-4', className)}
      {...props}
    />
  )
}

export function CardHeader({ className, ...props }: ComponentProps<'div'>) {
  return <div className={cn('mb-3 flex flex-col gap-1', className)} {...props} />
}

export function CardTitle({ className, ...props }: ComponentProps<'h2'>) {
  return <h2 className={cn('text-headline text-fg', className)} {...props} />
}

export function CardDescription({ className, ...props }: ComponentProps<'p'>) {
  return <p className={cn('text-callout font-normal text-fg-muted', className)} {...props} />
}
