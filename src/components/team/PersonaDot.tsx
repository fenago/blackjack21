import type { CSSProperties } from 'react'
import { cn } from '@/lib/utils'

/** Small colour dot for a persona. Colour is decorative: the name is always shown next to it. */
export function PersonaDot({ color, className }: { color: string; className?: string }) {
  return <span aria-hidden className={cn('persona-dot', className)} style={{ '--persona': color } as CSSProperties} />
}
