import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Sheet, SheetContent } from '@/components/ui/sheet'
import { Switch } from '@/components/ui/switch'
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group'
import type { ThemePreference } from '@/types'
import { useGame } from '@/ui/hooks/useGame'
import { usePrefs } from '@/ui/hooks/usePrefs'
import { useShell } from '@/ui/hooks/useShell'
import type { MotionPreference } from '@/ui/lib/prefs'

function Row({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-2 border-b border-border-subtle py-3 last:border-b-0">
      <div className="flex flex-col">
        <span className="text-body font-semibold" id={`row-${label.toLowerCase().replace(/\W+/g, '-')}`}>
          {label}
        </span>
        {hint && <span className="text-callout font-normal text-fg-muted">{hint}</span>}
      </div>
      {children}
    </div>
  )
}

function SettingsBody() {
  const { prefs, setPref } = usePrefs()
  const { resetBankroll, round } = useGame()
  const [confirm, setConfirm] = useState(false)
  const between = round.phase === 'betting' || round.phase === 'settled'
  return (
    <div className="flex flex-col">
      <Row label="Theme">
        <ToggleGroup type="single" value={prefs.theme} onValueChange={(v) => v && setPref('theme', v as ThemePreference)} aria-labelledby="row-theme">
          <ToggleGroupItem value="dark">Dark</ToggleGroupItem>
          <ToggleGroupItem value="light">Light</ToggleGroupItem>
          <ToggleGroupItem value="system">Match system</ToggleGroupItem>
        </ToggleGroup>
      </Row>
      <Row label="Reduce motion">
        <ToggleGroup type="single" value={prefs.motion} onValueChange={(v) => v && setPref('motion', v as MotionPreference)} aria-labelledby="row-reduce-motion">
          <ToggleGroupItem value="system">Match system</ToggleGroupItem>
          <ToggleGroupItem value="reduced">On</ToggleGroupItem>
          <ToggleGroupItem value="full">Off</ToggleGroupItem>
        </ToggleGroup>
      </Row>
      <Row label="Reduce transparency" hint="Solid panels instead of glass.">
        <ToggleGroup type="single" value={prefs.transparency} onValueChange={(v) => v && setPref('transparency', v as MotionPreference)} aria-labelledby="row-reduce-transparency">
          <ToggleGroupItem value="system">Match system</ToggleGroupItem>
          <ToggleGroupItem value="reduced">On</ToggleGroupItem>
          <ToggleGroupItem value="full">Off</ToggleGroupItem>
        </ToggleGroup>
      </Row>
      <Row label="Table ambience" hint="Slow background glow on the table. Dark theme only; off when motion is reduced.">
        <div className="flex min-h-11 items-center gap-3">
          <Switch id="ambience" checked={prefs.ambience} onCheckedChange={(v) => setPref('ambience', v)} aria-labelledby="row-table-ambience" />
          <span className="text-callout" aria-hidden>
            {prefs.ambience ? 'On' : 'Off'}
          </span>
        </div>
      </Row>
      <Row label="Bankroll" hint={between ? 'Practice chips for this session only.' : 'Available between hands.'}>
        {!confirm ? (
          <Button variant="outline" size="md" className="self-start" aria-disabled={!between} onClick={() => between && setConfirm(true)}>
            Reset bankroll to 1,000
          </Button>
        ) : (
          <div className="flex flex-wrap gap-2">
            <Button
              variant="destructive"
              size="md"
              onClick={() => {
                resetBankroll()
                setConfirm(false)
              }}
            >
              Yes, reset to 1,000
            </Button>
            <Button variant="ghost" size="md" onClick={() => setConfirm(false)}>
              Cancel
            </Button>
          </div>
        )}
      </Row>
    </div>
  )
}

const SHORTCUTS: [string, string][] = [
  ['H', 'Hit'],
  ['S', 'Stand'],
  ['D', 'Double'],
  ['P', 'Split'],
  ['R', 'Surrender'],
  ['Space / Enter', 'Deal (between hands) · skip the dealer'],
  ['Esc', 'Close a sheet or the coach hint'],
  ['?', 'Show this list'],
]

function ShortcutsBody() {
  return (
    <dl className="grid grid-cols-[auto_1fr] items-center gap-x-4 gap-y-3">
      {SHORTCUTS.map(([k, v]) => (
        <div key={k} className="contents">
          <dt>
            <kbd className="kbd px-2">{k}</kbd>
          </dt>
          <dd className="text-body">{v}</dd>
        </div>
      ))}
      <p className="col-span-2 text-callout font-normal text-fg-muted">Shortcuts are off while you type in a field or a sheet is open.</p>
    </dl>
  )
}

function AboutBody() {
  return (
    <div className="flex flex-col gap-3 text-body">
      <p>
        <strong>Educational simulator. No real money.</strong> Blackjack21 helps you learn blackjack strategy and compare strategies in simulation. Chips are
        practice units with no cash value.
      </p>
      <p>Nothing here is gambling advice. Simulated results don't predict what happens at a real table, and no betting system removes the house edge.</p>
      <p className="text-callout font-normal text-fg-muted">
        Cards and images: Deck of Cards API (deckofcardsapi.com). If it is unavailable, the app deals from its built-in shuffler. Some animations use React
        Bits components (MIT + Commons Clause).
      </p>
    </div>
  )
}

export function AppSheets() {
  const { sheet, closeSheet } = useShell()
  const onOpenChange = (open: boolean) => {
    if (!open) closeSheet()
  }
  return (
    <>
      <Sheet open={sheet === 'settings'} onOpenChange={onOpenChange}>
        <SheetContent title="Settings">
          <SettingsBody />
        </SheetContent>
      </Sheet>
      <Sheet open={sheet === 'shortcuts'} onOpenChange={onOpenChange}>
        <SheetContent title="Keyboard shortcuts" className="md:w-[560px]">
          <ShortcutsBody />
        </SheetContent>
      </Sheet>
      <Sheet open={sheet === 'about'} onOpenChange={onOpenChange}>
        <SheetContent title="About & disclaimer">
          <AboutBody />
        </SheetContent>
      </Sheet>
    </>
  )
}
