import { Info, Scale } from 'lucide-react'
import { forwardRef, Fragment } from 'react'
import { AnimatedNumber } from '@/components/AnimatedNumber'
import { cn } from '@/lib/utils'
import type { Verdict } from '@/ui/lib/verdict'

/** Renders "**bold**" markers as <strong>. */
export function Rich({ text }: { text: string }) {
  return (
    <>
      {text.split('**').map((part, i) => (
        <Fragment key={i}>{i % 2 ? <strong className="font-semibold text-fg">{part}</strong> : part}</Fragment>
      ))}
    </>
  )
}

/** Verdict panel (lab.md 4.4): sentence first, complete at once; key number counts up. */
export const VerdictPanel = forwardRef<HTMLHeadingElement, { verdict: Verdict; keyValue: number | null; partial?: boolean }>(
  function VerdictPanel({ verdict, keyValue, partial = false }, ref) {
    return (
      <section className="glass-2 glass-flat relative flex flex-col gap-2 p-6 md:p-8" aria-labelledby="results-heading" data-testid="verdict">
        {partial && (
          <span className="absolute top-4 right-4 inline-flex h-6 items-center rounded-full border border-warning/40 px-2 text-footnote font-semibold text-warning">
            Partial
          </span>
        )}
        <h2 ref={ref} id="results-heading" tabIndex={-1} className="text-title-2 outline-none">
          {verdict.title}
        </h2>
        {verdict.kind === 'close' ? (
          <p className="flex items-center gap-2 text-title-1">
            <Scale aria-hidden className="size-6" />
            Too close to call
          </p>
        ) : (
          keyValue != null && (
            <p className={cn('text-[2.25rem] leading-tight font-semibold tracking-[-0.02em] md:text-display', verdict.keyPositive ? 'text-success' : 'text-fg')}>
              <AnimatedNumber value={keyValue * 100} decimals={2} signed suffix="%" />
              {partial && '*'}
              <span className="ml-2 text-headline text-fg-muted">per hand</span>
            </p>
          )
        )}
        <p className="text-body text-fg-muted" data-testid="verdict-text">
          <Rich text={verdict.comparison} />
        </p>
        {verdict.confidence && (
          <p className="flex items-start gap-2 text-callout text-fg-muted">
            <Info aria-hidden className="mt-0.5 size-4 shrink-0" />
            {verdict.confidence}
          </p>
        )}
      </section>
    )
  },
)
