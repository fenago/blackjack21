import { lazy, Suspense, useEffect, useState } from 'react'
import { usePrefs } from '@/ui/hooks/usePrefs'
import { useReducedMotion } from '@/ui/hooks/useReducedMotion'
import { resolveTheme } from '@/ui/lib/prefs'

const Aurora = lazy(() => import('@/components/reactbits/Aurora/Aurora'))

type NavigatorExtra = Navigator & { connection?: { saveData?: boolean } }

function lowPower(): boolean {
  const n = navigator as NavigatorExtra
  return (n.hardwareConcurrency ?? 8) <= 4 || n.connection?.saveData === true
}

/**
 * Optional "Table ambience" (Aurora, manifest A3): dark theme only, never under reduced motion or
 * low power, loaded after idle, paused while cards move or a result shows. Purely decorative.
 */
export function TableAmbience({ paused }: { paused: boolean }) {
  const { prefs } = usePrefs()
  const reduced = useReducedMotion()
  const [ready, setReady] = useState(false)
  const dark = resolveTheme(prefs.theme, typeof window.matchMedia === 'function' && window.matchMedia('(prefers-color-scheme: dark)').matches) === 'dark'
  const enabled = prefs.ambience && dark && !reduced && !lowPower()

  useEffect(() => {
    if (!enabled) return
    const w = window as Window & { requestIdleCallback?: (cb: () => void) => number; cancelIdleCallback?: (id: number) => void }
    if (w.requestIdleCallback) {
      const id = w.requestIdleCallback(() => setReady(true))
      return () => w.cancelIdleCallback?.(id)
    }
    const t = window.setTimeout(() => setReady(true), 1500)
    return () => window.clearTimeout(t)
  }, [enabled])

  if (!enabled || !ready) return null
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 z-0">
      <Suspense fallback={null}>
        <Aurora
          colorStops={['#0F3D30', '#1F6B52', '#123F33']}
          amplitude={0.6}
          blend={0.6}
          speed={0.25}
          glow={0.3}
          brightness={0.9}
          layers={1}
          opacity={0.35}
          mouseInteraction={false}
          intro={false}
          paused={paused}
          dpr={Math.min(window.devicePixelRatio || 1, 1.5)}
        />
      </Suspense>
    </div>
  )
}
