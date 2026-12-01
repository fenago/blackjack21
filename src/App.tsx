import { MotionConfig } from 'motion/react'
import { lazy, Suspense, type ReactNode } from 'react'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { ErrorBoundary } from '@/components/ErrorBoundary'
import { AppShell } from '@/components/layout/AppShell'
import { TooltipProvider } from '@/components/ui/tooltip'
import { AnnouncerProvider } from '@/ui/hooks/useAnnouncer'
import { GameProvider } from '@/ui/hooks/useGame'
import { PrefsProvider } from '@/ui/hooks/usePrefs'
import { useReducedMotion } from '@/ui/hooks/useReducedMotion'
import { ShellProvider } from '@/ui/hooks/useShell'
import { SimulationProvider } from '@/ui/hooks/useSimulation'
import { ToastProvider } from '@/ui/hooks/useToasts'
import PlayScreen from '@/ui/screens/PlayScreen'

// Strategy Lab is lazy-loaded (charts). The worker itself lives at app level (SimulationProvider).
const LabScreen = lazy(() => import('@/ui/screens/LabScreen'))
// Team console: lazy so it never grows the Play bundle.
const TeamScreen = lazy(() => import('@/ui/screens/TeamScreen'))

function Motion({ children }: { children: ReactNode }) {
  const reduced = useReducedMotion()
  return <MotionConfig reducedMotion={reduced ? 'always' : 'never'}>{children}</MotionConfig>
}

function LabFallback() {
  return (
    <div className="bg-lab flex-1 p-6" aria-busy="true">
      <div className="skeleton mx-auto h-8 max-w-[1200px]" />
    </div>
  )
}

/** Providers live above the routes so a Play hand and a Lab run both survive navigation. */
export default function App() {
  return (
    <PrefsProvider>
      <Motion>
        <TooltipProvider>
          <AnnouncerProvider>
            <ToastProvider>
              <ShellProvider>
                <SimulationProvider>
                  <GameProvider>
                    <BrowserRouter>
                      <AppShell>
                        <Routes>
                          <Route
                            path="/"
                            element={
                              <ErrorBoundary name="Play">
                                <PlayScreen />
                              </ErrorBoundary>
                            }
                          />
                          <Route
                            path="/lab"
                            element={
                              <ErrorBoundary name="Lab">
                                <Suspense fallback={<LabFallback />}>
                                  <LabScreen />
                                </Suspense>
                              </ErrorBoundary>
                            }
                          />
                          <Route
                            path="/team"
                            element={
                              <ErrorBoundary name="Team">
                                <Suspense fallback={<LabFallback />}>
                                  <TeamScreen />
                                </Suspense>
                              </ErrorBoundary>
                            }
                          />
                          <Route path="*" element={<Navigate to="/" replace />} />
                        </Routes>
                      </AppShell>
                    </BrowserRouter>
                  </GameProvider>
                </SimulationProvider>
              </ShellProvider>
            </ToastProvider>
          </AnnouncerProvider>
        </TooltipProvider>
      </Motion>
    </PrefsProvider>
  )
}
