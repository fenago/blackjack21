import { cn } from '@/lib/utils'
import { useShell } from '@/ui/hooks/useShell'

/** Disclaimer footer on every screen (AC-DISC-01, OPS-01). */
export function Footer({ onFelt = false, className }: { onFelt?: boolean; className?: string }) {
  const { openSheet } = useShell()
  return (
    <footer className={cn('px-6 py-4 text-center text-footnote', onFelt ? 'text-on-felt-muted' : 'text-fg-muted', className)}>
      <span>Educational simulator. No real money.</span>{' '}
      <span aria-hidden>·</span>{' '}
      <button type="button" className="inline-flex min-h-6 items-center text-info underline underline-offset-2" onClick={() => openSheet('about')}>
        About &amp; disclaimer
      </button>
    </footer>
  )
}
