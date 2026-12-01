import { DEFAULT_PREFERENCES, type Preferences } from '@/types'

/**
 * UI-only extension of Kai's `Preferences`. IA's Settings sheet offers a three-way
 * "Reduce motion" (Match system / On / Off); `Preferences.reducedEffects` can only say on/off,
 * so the three-way choice lives here and `reducedEffects` mirrors "On".
 */
export type MotionPreference = 'system' | 'reduced' | 'full'

export interface UiPreferences extends Preferences {
  motion: MotionPreference
  /** Phone: "Coach & count" panel expanded. */
  coachPanelOpen: boolean
}

export const DEFAULT_UI_PREFERENCES: UiPreferences = {
  ...DEFAULT_PREFERENCES,
  motion: 'system',
  coachPanelOpen: false,
}

/** Resolve the theme attribute ("Match system" resolved in JS, attribute always set). */
export function resolveTheme(theme: Preferences['theme'], systemDark: boolean): 'dark' | 'light' {
  if (theme === 'system') return systemDark ? 'dark' : 'light'
  return theme
}

/** Apply preferences to <html> (data-theme, data-motion). No inline script: CSP blocks it. */
export function applyPrefsToDocument(prefs: UiPreferences, root: HTMLElement = document.documentElement): void {
  const systemDark = typeof window.matchMedia === 'function' && window.matchMedia('(prefers-color-scheme: dark)').matches
  root.dataset.theme = resolveTheme(prefs.theme, systemDark)
  if (prefs.motion === 'system') delete root.dataset.motion
  else root.dataset.motion = prefs.motion
}
