import { Spade } from 'lucide-react'
import { useState } from 'react'
import { CARD_BACK_URL } from '@/types'
import { cn } from '@/lib/utils'

/** API card back (Ace default 1); if the image fails, a CSS back (Lumen's branded-back proposal). */
export function CardBack({ className, style }: { className?: string; style?: React.CSSProperties }) {
  const [failed, setFailed] = useState(false)
  if (failed)
    return (
      <span
        aria-hidden
        className={cn('grid h-full w-full place-items-center rounded-[inherit] bg-surface shadow-[inset_0_0_0_3px_var(--surface-solid),inset_0_0_0_4px_var(--accent)]', className)}
        style={style}
      >
        <Spade className="size-1/3 text-accent" fill="currentColor" />
      </span>
    )
  return <img src={CARD_BACK_URL} width={226} height={314} alt="" className={cn('block h-full w-full', className)} style={style} onError={() => setFailed(true)} />
}
