import { CircleCheck, FlaskConical, Moon, Settings, Spade, Sun, Users } from 'lucide-react'
import { NavLink, useLocation } from 'react-router-dom'
import { Button } from '@/components/ui/button'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { cn } from '@/lib/utils'
import { usePrefs } from '@/ui/hooks/usePrefs'
import { useShell } from '@/ui/hooks/useShell'
import { useSimulation } from '@/ui/hooks/useSimulation'
import { useGame } from '@/ui/hooks/useGame'
import { fmtInt } from '@/ui/lib/format'
import { resolveTheme } from '@/ui/lib/prefs'

function LabBadge({ compact = false }: { compact?: boolean }) {
  const { percent, unseen } = useSimulation()
  const { pathname } = useLocation()
  if (percent != null)
    return (
      <span
        className={cn('tabular inline-flex h-5 items-center rounded-full bg-accent-soft px-2 text-footnote font-semibold text-accent', compact && 'absolute -top-1 -right-4')}
        data-testid="lab-badge"
      >
        <span className="sr-only">running, </span>
        {percent}%
      </span>
    )
  if (unseen && pathname !== '/lab')
    return (
      <span
        className={cn('inline-flex h-5 items-center gap-1 rounded-full bg-accent-soft px-2 text-footnote font-semibold text-accent', compact && 'absolute -top-1 -right-6')}
        data-testid="lab-badge"
      >
        <CircleCheck aria-hidden className="size-3" />
        {compact ? <span className="sr-only">Results ready</span> : 'Results ready'}
      </span>
    )
  return null
}

const linkClass = ({ isActive }: { isActive: boolean }) =>
  cn(
    'inline-flex h-9 items-center gap-2 rounded-full px-3.5 text-callout transition-colors duration-(--motion-dur-fast)',
    isActive ? 'bg-accent-soft font-semibold text-fg underline decoration-2 underline-offset-[6px]' : 'text-fg-muted hover:bg-border-subtle hover:text-fg',
  )

function Wordmark() {
  return (
    <NavLink to="/" className="inline-flex min-h-11 items-center gap-2 rounded-md text-headline tracking-[-0.01em] text-fg">
      <Spade aria-hidden className="size-5 text-accent" fill="currentColor" />
      Blackjack21
    </NavLink>
  )
}

export function NavBar() {
  const { prefs, setPref } = usePrefs()
  const { openSheet } = useShell()
  const { pathname } = useLocation()
  const { bankrollDisplay } = useGame()
  const resolvedDark =
    resolveTheme(prefs.theme, typeof window.matchMedia === 'function' && window.matchMedia('(prefers-color-scheme: dark)').matches) === 'dark'
  const themeLabel = `Theme: ${resolvedDark ? 'Dark' : 'Light'}. Switch to ${resolvedDark ? 'light' : 'dark'}`

  return (
    <header
      className="glass-2 sticky top-0 z-30 h-12 rounded-none border-x-0 border-t-0 md:h-14"
      style={{ boxShadow: '0 1px 0 var(--glass-border)' }}
    >
      <div className="mx-auto flex h-full max-w-[1264px] items-center gap-6 px-4 md:px-6 xl:px-8">
        <Wordmark />
        <nav aria-label="Main" className="hidden md:block">
          <ul className="flex h-9 items-center gap-1 rounded-full border border-glass-border bg-glass-1 p-1">
            <li>
              <NavLink to="/" end className={linkClass}>
                Play
              </NavLink>
            </li>
            <li>
              <NavLink to="/lab" className={linkClass}>
                Strategy Lab
                <LabBadge />
              </NavLink>
            </li>
            <li>
              <NavLink to="/team" className={linkClass}>
                Team
              </NavLink>
            </li>
          </ul>
        </nav>
        <div className="ml-auto flex items-center gap-1">
          {pathname === '/' && (
            <span className="tabular mr-2 text-headline md:hidden" aria-label={`Bankroll ${fmtInt(bankrollDisplay)} units`}>
              {fmtInt(bankrollDisplay)} <span className="text-callout text-fg-muted">u</span>
            </span>
          )}
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                aria-label={themeLabel}
                className="hidden md:inline-flex"
                onClick={() => setPref('theme', resolvedDark ? 'light' : 'dark')}
              >
                {resolvedDark ? <Moon aria-hidden className="size-5" /> : <Sun aria-hidden className="size-5" />}
              </Button>
            </TooltipTrigger>
            <TooltipContent>Theme: {resolvedDark ? 'Dark' : 'Light'}{prefs.theme === 'system' ? ' (system)' : ''}</TooltipContent>
          </Tooltip>
          <Tooltip>
            <TooltipTrigger asChild>
              <Button variant="ghost" size="icon" aria-label="Settings" onClick={() => openSheet('settings')} data-testid="open-settings">
                <Settings aria-hidden className="size-5" />
              </Button>
            </TooltipTrigger>
            <TooltipContent>Settings</TooltipContent>
          </Tooltip>
        </div>
      </div>
    </header>
  )
}

export function TabBar() {
  const tab = ({ isActive }: { isActive: boolean }) =>
    cn(
      'relative flex min-h-14 flex-1 flex-col items-center justify-center gap-1 text-footnote',
      isActive ? 'font-semibold text-fg before:absolute before:top-0 before:h-1 before:w-5 before:rounded-full before:bg-accent' : 'text-fg-muted',
    )
  return (
    <nav aria-label="Main" className="glass-2 pb-safe fixed inset-x-0 bottom-0 z-30 rounded-none border-x-0 border-b-0 md:hidden">
      <ul className="flex h-16">
        <li className="flex flex-1">
          <NavLink to="/" end className={tab}>
            <Spade aria-hidden className="size-6" />
            Play
          </NavLink>
        </li>
        <li className="flex flex-1">
          <NavLink to="/lab" className={tab}>
            <span className="relative">
              <FlaskConical aria-hidden className="size-6" />
              <LabBadge compact />
            </span>
            Lab
          </NavLink>
        </li>
        <li className="flex flex-1">
          <NavLink to="/team" className={tab}>
            <Users aria-hidden className="size-6" />
            Team
          </NavLink>
        </li>
      </ul>
    </nav>
  )
}
