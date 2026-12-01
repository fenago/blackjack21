import type { CoachMode } from '@/types'
import { AnimatedNumber } from '@/components/AnimatedNumber'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group'
import { cn } from '@/lib/utils'
import { useGame } from '@/ui/hooks/useGame'
import { usePrefs } from '@/ui/hooks/usePrefs'
import { fmtSigned, fmtSignedInt } from '@/ui/lib/format'

const Section = ({ title, children, className }: { title: string; children: React.ReactNode; className?: string }) => (
  <section className={cn('flex flex-col gap-2', className)}>
    <h2 className="text-callout text-fg-muted">{title}</h2>
    {children}
  </section>
)

export function BankrollPanel() {
  const { bankrollDisplay, lastDelta } = useGame()
  return (
    <Section title="Bankroll">
      <p className="flex items-baseline gap-2">
        <span className="text-display" data-testid="bankroll">
          <AnimatedNumber value={bankrollDisplay} />
        </span>
        <span className="text-callout">units</span>
      </p>
      <p className={cn('tabular min-h-5 text-callout', lastDelta != null && lastDelta > 0 ? 'text-success' : 'text-fg-muted')}>
        {lastDelta != null && lastDelta !== 0 ? `Last hand ${fmtSignedInt(lastDelta)}` : ''}
      </p>
    </Section>
  )
}

export function CoachPanel() {
  const { prefs, setPref } = usePrefs()
  const { tally } = useGame()
  return (
    <Section title="Coach (basic strategy hints)">
      <ToggleGroup
        type="single"
        value={prefs.coach}
        onValueChange={(v) => v && setPref('coach', v as CoachMode)}
        aria-label="Coach"
        className="grid w-full grid-cols-3 rounded-lg"
      >
        <ToggleGroupItem value="off" className="rounded-md px-2 text-center leading-tight">Off</ToggleGroupItem>
        <ToggleGroupItem value="after" className="rounded-md px-2 text-center leading-tight">Flag mistakes</ToggleGroupItem>
        <ToggleGroupItem value="before" className="rounded-md px-2 text-center leading-tight">Show best move</ToggleGroupItem>
      </ToggleGroup>
      {prefs.coach !== 'off' && (
        <p className="tabular text-callout" data-testid="coach-tally">
          Matched basic strategy on {tally.matched} of {tally.total} decisions.
        </p>
      )}
      <SurrenderSwitch />
    </Section>
  )
}

/** Table rule switch (Dr. Lee 2026-12-01). The engine picks the new rules up at the next deal, never mid-hand. */
function SurrenderSwitch() {
  const { prefs, setPref } = usePrefs()
  const { round } = useGame()
  const pending = round.rules.surrender !== (prefs.lateSurrender ? 'late' : 'none') && round.phase !== 'betting'
  return (
    <div className="flex flex-col gap-1">
      <div className="flex min-h-11 items-center gap-3">
        <Switch
          id="surrender-toggle"
          checked={prefs.lateSurrender}
          onCheckedChange={(v) => setPref('lateSurrender', v)}
          aria-describedby="surrender-note"
          data-testid="surrender-toggle"
        />
        <Label htmlFor="surrender-toggle" className="cursor-pointer text-body">
          Late surrender
        </Label>
      </div>
      <p id="surrender-note" className="text-footnote text-fg-muted">
        {pending ? 'Takes effect from the next hand.' : 'Give up half your bet on your first two cards. Applies from the next hand.'}
      </p>
    </div>
  )
}

export function CountPanel() {
  const { prefs, setPref } = usePrefs()
  const { count } = useGame()
  return (
    <Section title="Card count (Hi-Lo)">
      <div className="flex min-h-11 items-center gap-3">
        <Switch id="count-toggle" checked={prefs.showCount} onCheckedChange={(v) => setPref('showCount', v)} />
        <Label htmlFor="count-toggle" className="cursor-pointer text-body">
          Show the count
        </Label>
      </div>
      {prefs.showCount && (
        <p className="tabular text-callout" data-testid="count-readout">
          Running count <strong className="font-semibold">{fmtSigned(count.running, 0)}</strong> · True count{' '}
          <strong className="font-semibold">{fmtSigned(count.trueCount, 0)}</strong> · Decks left {count.decksRemaining.toFixed(1)}
        </p>
      )}
    </Section>
  )
}
