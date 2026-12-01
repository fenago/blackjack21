import { CircleHelp } from 'lucide-react'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'

/** Statistical term with a plain-language explanation (LAB-03.5): dotted underline + help button. */
export function Term({ children, explain }: { children: React.ReactNode; explain: string }) {
  return (
    <span className="inline-flex items-center gap-1">
      <span className="underline decoration-dotted decoration-1 underline-offset-[3px]">
        {children}
      </span>
      <Tooltip>
        <TooltipTrigger asChild>
          <button type="button" className="inline-grid size-6 place-items-center rounded-full text-fg-muted hover:text-fg" aria-label={`What is ${typeof children === 'string' ? children : 'this'}?`}>
            <CircleHelp aria-hidden className="size-3.5" />
          </button>
        </TooltipTrigger>
        <TooltipContent>{explain}</TooltipContent>
      </Tooltip>
    </span>
  )
}

export const EXPLAIN = {
  ev: 'Average result per hand (expected value): how much a strategy wins or loses per hand on average, as a % of a 1-unit bet.',
  range: '95% range (confidence interval): the true average is very likely inside this range. Narrower with more hands.',
  houseEdge: "House edge: the casino's long-run advantage, as a % of the money bet on each hand's first bet.",
  sd: 'Swing per hand (standard deviation): how much a single hand typically varies from the average, in units.',
} as const
