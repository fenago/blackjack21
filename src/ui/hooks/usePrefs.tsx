import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { applyPrefsToDocument, DEFAULT_UI_PREFERENCES, type UiPreferences } from '@/ui/lib/prefs'
import { readJson, STORAGE_KEYS, writeJson } from '@/ui/lib/storage'

interface PrefsContextValue {
  prefs: UiPreferences
  setPref: <K extends keyof UiPreferences>(key: K, value: UiPreferences[K]) => void
}

const PrefsContext = createContext<PrefsContextValue | null>(null)

export function loadPrefs(): UiPreferences {
  return { ...DEFAULT_UI_PREFERENCES, ...readJson<Partial<UiPreferences>>(STORAGE_KEYS.prefs, {}) }
}

export function PrefsProvider({ children, initial }: { children: ReactNode; initial?: UiPreferences }) {
  const [prefs, setPrefs] = useState<UiPreferences>(() => initial ?? loadPrefs())

  const setPref = useCallback(<K extends keyof UiPreferences>(key: K, value: UiPreferences[K]) => {
    setPrefs((prev) => {
      const next = { ...prev, [key]: value }
      if (key === 'motion') next.reducedEffects = value === 'reduced'
      writeJson(STORAGE_KEYS.prefs, next)
      return next
    })
  }, [])

  useEffect(() => {
    applyPrefsToDocument(prefs)
    if (prefs.theme !== 'system' || typeof window.matchMedia !== 'function') return
    const mq = window.matchMedia('(prefers-color-scheme: dark)')
    const onChange = () => applyPrefsToDocument(prefs)
    mq.addEventListener('change', onChange)
    return () => mq.removeEventListener('change', onChange)
  }, [prefs])

  const value = useMemo(() => ({ prefs, setPref }), [prefs, setPref])
  return <PrefsContext.Provider value={value}>{children}</PrefsContext.Provider>
}

export function usePrefs(): PrefsContextValue {
  const ctx = useContext(PrefsContext)
  if (!ctx) throw new Error('usePrefs must be used inside <PrefsProvider>')
  return ctx
}
