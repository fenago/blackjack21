import { ChevronDown } from 'lucide-react'
import { ActionBar } from '@/components/play/ActionBar'
import { BannerZone } from '@/components/play/ResultBanner'
import { BetCircle, ChipTray } from '@/components/play/Chips'
import { CoachHint } from '@/components/play/CoachHint'
import { BankrollPanel, CoachPanel, CountPanel } from '@/components/play/RailPanels'
import { OfflineBadge, ShoeMeter, ShoeObject } from '@/components/play/Shoe'
import { TableAmbience } from '@/components/play/TableAmbience'
import { DealerArea, PlayerArea } from '@/components/play/TableHands'
import { Footer } from '@/components/layout/Footer'
import { IntroNotice } from '@/components/layout/IntroNotice'
import { cn } from '@/lib/utils'
import { useGame } from '@/ui/hooks/useGame'
import { usePrefs } from '@/ui/hooks/usePrefs'
import { useShortcuts } from '@/ui/hooks/useShortcuts'

/**
 * Play (`/`): glass table on felt. Layout per docs/ui/screens/play.md: desktop rail (>= 1024),
 * tablet rail cards under the table, phone HUD row + inline "Coach & count" panel and sticky controls.
 * All game state comes from the app-level GameProvider (engine by Dex).
 */
export default function PlayScreen() {
  const game = useGame()
  const { prefs, setPref } = usePrefs()
  const { round, busy, act, deal, skipDealer, canDeal } = game
  const betweenRounds = round.phase === 'betting' || round.phase === 'settled'

  useShortcuts({
    onAction: act,
    onDeal: () => canDeal && deal(),
    onSkip: skipDealer,
  })

  return (
    // overflow-clip, not overflow-hidden: hidden makes this a scroll container and breaks the sticky controls (QA F2).
    <div className="bg-felt relative flex flex-1 flex-col overflow-clip">
      <TableAmbience paused={busy || round.phase === 'settled' || round.phase === 'dealerTurn'} />
      <h1 className="sr-only">Play blackjack</h1>
      <div className="relative z-10 mx-auto grid w-full max-w-[1544px] flex-1 gap-x-6 px-4 md:px-6 lg:grid-cols-[minmax(0,1fr)_var(--rail-w)]">
        {/* Fits the viewport below the sticky nav: the table flexes, the controls are always on screen. */}
        <div className="play-fit flex min-w-0 flex-col items-center gap-3 pt-3">
          {/* Phone HUD row */}
          <div className="flex w-full items-center justify-between gap-3 md:hidden">
            <div className="glass-1 glass-flat flex items-center gap-2 rounded-full px-3 py-1.5">
              <ShoeMeter compact />
            </div>
            <OfflineBadge />
            <button
              type="button"
              className="glass-1 glass-flat inline-flex min-h-11 items-center gap-1 rounded-full px-3 text-callout"
              aria-expanded={prefs.coachPanelOpen}
              aria-controls="coach-count-panel"
              onClick={() => setPref('coachPanelOpen', !prefs.coachPanelOpen)}
            >
              Coach &amp; count
              <ChevronDown aria-hidden className={cn('size-4 transition-transform duration-(--motion-dur-fast)', prefs.coachPanelOpen && 'rotate-180')} />
            </button>
          </div>
          {prefs.coachPanelOpen && (
            <div id="coach-count-panel" className="glass-2 glass-flat flex w-full flex-col gap-4 p-4 md:hidden">
              <CoachPanel />
              <CountPanel />
            </div>
          )}

          {/* Table: a size container; --card-w follows its height and width (theme.css .table-fit). */}
          <div
            className="table-fit relative flex min-h-[340px] w-full max-w-[1120px] flex-1 flex-col items-center justify-center gap-2"
            data-hands={Math.max(1, round.hands.length)}
          >
            {/* First-visit intro overlays the (still empty) dealer area: no table height, gone after the first deal. */}
            <IntroNotice collapse={round.phase !== 'betting'} className="absolute inset-x-0 top-0 z-20 mx-auto" />
            {/* Inner block is as tall as the hands, so the shoe sits beside the dealer row, inside the table. */}
            <div className="relative flex w-full flex-col items-center gap-2">
              <ShoeObject className="absolute top-0 right-0" />
              <DealerArea />
              <BannerZone />
              <PlayerArea />
            </div>
          </div>

          {/* Controls: sticky above the tab bar on phone */}
          <div className="sticky bottom-[calc(64px+env(safe-area-inset-bottom))] z-30 flex w-full max-w-[880px] flex-col items-center gap-2 md:relative md:bottom-auto">
            <div className="flex w-full justify-center md:absolute md:-translate-y-full md:pb-3">
              <CoachHint />
            </div>
            <div className="flex w-full flex-col items-center gap-2 md:flex-row md:flex-wrap md:items-center md:justify-center md:gap-3">
              <BetCircle />
              {betweenRounds && <ChipTray />}
              <ActionBar />
            </div>
          </div>
          <Footer onFelt className="py-2" />
        </div>

        <aside aria-label="Table info" className="glass-2 hidden h-fit flex-col gap-4 p-4 max-lg:mb-4 md:grid md:grid-cols-2 lg:sticky lg:top-[calc(var(--nav-h)+12px)] lg:mt-3 lg:flex lg:max-h-[calc(100dvh-var(--nav-h)-24px)] lg:flex-col lg:overflow-y-auto">
          <BankrollPanel />
          <div className="hidden md:block lg:hidden" />
          <hr className="border-border-subtle md:col-span-2" />
          <CoachPanel />
          <CountPanel />
          <hr className="border-border-subtle md:col-span-2" />
          <section className="flex flex-col gap-2 md:col-span-2">
            <h2 className="text-callout text-fg-muted">Shoe</h2>
            <ShoeMeter />
          </section>
        </aside>
      </div>
    </div>
  )
}
