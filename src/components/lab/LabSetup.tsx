import { Check, Play, Shuffle } from 'lucide-react'
import { useId } from 'react'
import { RULES_PRESETS, SIM_HAND_OPTIONS, type RulesPresetId, type StrategyInfo } from '@/types'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group'
import { cn } from '@/lib/utils'
import { MAX_STRATEGIES, MIN_STRATEGIES, parseSeed, type LabForm } from '@/ui/hooks/useLabConfig'
import { fmtInt } from '@/ui/lib/format'
import { Swatch } from './Swatch'

const SHORT: Record<number, string> = { 10_000: '10k', 100_000: '100k', 1_000_000: '1M' }

export function LabSetup({
  form,
  update,
  strategies,
  locked,
  canRun,
  onRun,
  children,
}: {
  form: LabForm
  update: (p: Partial<LabForm>) => void
  strategies: StrategyInfo[]
  locked: boolean
  canRun: boolean
  onRun: () => void
  /** Replaces the Run area while running (progress block). */
  children?: React.ReactNode
}) {
  const ids = useId()
  const preset = RULES_PRESETS.find((p) => p.id === form.presetId) ?? RULES_PRESETS[0]
  const seedOk = parseSeed(form.seedText) !== null
  const count = form.strategyIds.length
  const runReason = locked
    ? 'Running… cancel to change settings.'
    : count < MIN_STRATEGIES
      ? 'Pick at least 2 strategies to compare.'
      : !seedOk
        ? 'Enter a whole-number seed.'
        : null

  const toggle = (id: string) => {
    if (locked) return
    const on = form.strategyIds.includes(id)
    if (on) update({ strategyIds: form.strategyIds.filter((x) => x !== id) })
    else if (count < MAX_STRATEGIES) update({ strategyIds: [...form.strategyIds, id] })
  }

  return (
    <form
      aria-label="Simulation setup"
      className="glass-2 glass-flat flex flex-col gap-5 p-4 md:p-6"
      onSubmit={(e) => {
        e.preventDefault()
        if (canRun && !locked) onRun()
      }}
    >
      <fieldset disabled={locked} className="flex flex-col gap-5 disabled:opacity-60 md:max-lg:grid md:max-lg:grid-cols-2 md:max-lg:gap-6">
        <div className="flex flex-col gap-5">
          <div className="flex flex-col gap-2">
            <Label htmlFor={`${ids}-rules`} className="text-fg-muted">
              Table rules
            </Label>
            <Select value={form.presetId} onValueChange={(v) => update({ presetId: v as RulesPresetId })} disabled={locked}>
              <SelectTrigger id={`${ids}-rules`} aria-describedby={`${ids}-rules-hint`}>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {RULES_PRESETS.map((p) => (
                  <SelectItem key={p.id} value={p.id}>
                    {p.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <p id={`${ids}-rules-hint`} className="text-footnote text-fg-muted">
              {preset.description}
            </p>
          </div>

          <div className="flex flex-col gap-2">
            <span id={`${ids}-hands`} className="text-callout text-fg-muted">
              Hands to simulate
            </span>
            <ToggleGroup
              type="single"
              value={String(form.hands)}
              onValueChange={(v) => v && update({ hands: Number(v) })}
              aria-labelledby={`${ids}-hands`}
              disabled={locked}
            >
              {SIM_HAND_OPTIONS.map((h) => (
                <ToggleGroupItem key={h} value={String(h)} aria-label={`${fmtInt(h)} hands`}>
                  <span className="sm:hidden">{SHORT[h]}</span>
                  <span className="hidden sm:inline">{fmtInt(h)}</span>
                </ToggleGroupItem>
              ))}
            </ToggleGroup>
            {form.hands >= 1_000_000 && <p className="text-footnote text-fg-muted">Most accurate; takes longer.</p>}
          </div>

          <div className="flex flex-col gap-2">
            <Label htmlFor={`${ids}-seed`} className="text-fg-muted">
              Seed
            </Label>
            <div className="flex items-center gap-2">
              <input
                id={`${ids}-seed`}
                inputMode="numeric"
                value={form.seedText}
                onChange={(e) => update({ seedText: e.target.value })}
                aria-invalid={!seedOk}
                aria-describedby={`${ids}-seed-hint`}
                className="tabular h-11 w-32 rounded-md border border-border-strong bg-glass-1 px-3 text-body text-fg aria-invalid:border-warning"
              />
              <Button variant="ghost" size="md" onClick={() => update({ seedText: String(Math.floor(Math.random() * 2 ** 31)) })} disabled={locked}>
                <Shuffle aria-hidden className="size-4" />
                New seed
              </Button>
            </div>
            <p id={`${ids}-seed-hint`} className={cn('text-footnote', seedOk ? 'text-fg-muted' : 'text-warning')}>
              {seedOk ? 'Same seed = same cards, so results repeat.' : 'Enter a whole number.'}
            </p>
          </div>
        </div>

        <fieldset className="flex flex-col gap-2" aria-describedby={`${ids}-strat-hint`}>
          <legend className="mb-2 text-callout text-fg-muted">Strategies (2–4)</legend>
          {strategies.map((s) => {
            const checked = form.strategyIds.includes(s.id)
            const full = !checked && count >= MAX_STRATEGIES
            const idx = checked ? form.strategyIds.indexOf(s.id) : -1
            return (
              <label
                key={s.id}
                className={cn(
                  'glass-1 glass-flat relative flex min-h-14 cursor-pointer items-center gap-3 px-4 py-3',
                  checked && 'border-accent bg-accent-soft',
                  full && 'cursor-not-allowed opacity-45',
                )}
              >
                <span className="relative grid size-5 shrink-0 place-items-center">
                  <input
                    type="checkbox"
                    checked={checked}
                    disabled={full || locked}
                    aria-describedby={full ? `${ids}-full` : undefined}
                    onChange={() => toggle(s.id)}
                    className="peer size-5 appearance-none rounded-[6px] border border-border-strong checked:border-accent checked:bg-accent"
                    data-testid={`strategy-${s.id}`}
                  />
                  <Check aria-hidden className="pointer-events-none absolute size-3.5 text-accent-contrast opacity-0 peer-checked:opacity-100" strokeWidth={3} />
                </span>
                <span className="flex min-w-0 flex-1 flex-col">
                  <span className="text-body font-semibold">{s.name}</span>
                  <span className="text-footnote text-fg-muted">{s.description}</span>
                </span>
                {idx >= 0 && <Swatch index={idx} />}
              </label>
            )
          })}
          <p id={`${ids}-strat-hint`} className="text-footnote text-fg-muted">
            {count >= MAX_STRATEGIES ? <span id={`${ids}-full`}>Compare up to 4 at once.</span> : count < MIN_STRATEGIES ? 'Pick at least 2 strategies to compare.' : `${count} selected. The first one is the baseline.`}
          </p>
        </fieldset>
      </fieldset>

      <div className="sticky bottom-[calc(64px+env(safe-area-inset-bottom))] -mx-4 flex flex-col gap-2 border-t border-border-subtle px-4 pt-4 max-md:bg-(--glass-fallback-bg) max-md:pb-3 max-md:backdrop-blur-[20px] md:static md:mx-0 md:border-t md:px-0">
        {children ?? (
          <>
            <Button
              type="submit"
              variant="primary"
              size="xl"
              className="w-full"
              aria-disabled={!canRun || !!runReason}
              aria-describedby={`${ids}-run-hint`}
              data-testid="run"
            >
              <Play aria-hidden className="size-[18px]" />
              Run comparison
            </Button>
            <p id={`${ids}-run-hint`} className={cn('text-footnote', runReason ? 'text-warning' : 'text-fg-muted')}>
              {runReason ?? 'All strategies play the same shuffled cards.'}
            </p>
          </>
        )}
      </div>
    </form>
  )
}
