import type { ReactNode } from 'react'
import { useShell } from '@/ui/hooks/useShell'
import { useShortcuts } from '@/ui/hooks/useShortcuts'
import { NavBar, TabBar } from './NavBar'
import { AppSheets } from './Sheets'
import { ToastViewport } from './ToastViewport'

export function AppShell({ children }: { children: ReactNode }) {
  const { openSheet } = useShell()
  useShortcuts({ onHelp: () => openSheet('shortcuts') })
  return (
    <div className="flex min-h-dvh flex-col">
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:rounded-md focus:bg-surface focus:px-3 focus:py-2">
        Skip to content
      </a>
      <NavBar />
      <main id="main" tabIndex={-1} className="flex flex-1 flex-col pb-[calc(64px+env(safe-area-inset-bottom))] outline-none md:pb-0">
        {children}
      </main>
      <TabBar />
      <ToastViewport />
      <AppSheets />
    </div>
  )
}
