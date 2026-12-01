import { createContext, useCallback, useContext, useMemo, useRef, useState, type ReactNode } from 'react'

export type SheetId = 'settings' | 'shortcuts' | 'about'

interface ShellValue {
  sheet: SheetId | null
  openSheet: (id: SheetId) => void
  closeSheet: () => void
}
const ShellContext = createContext<ShellValue | null>(null)

/** Which sheet is open. Radix Dialog returns focus to the opener; for keyboard-opened sheets ("?") we restore it. */
export function ShellProvider({ children }: { children: ReactNode }) {
  const [sheet, setSheet] = useState<SheetId | null>(null)
  const opener = useRef<HTMLElement | null>(null)
  const openSheet = useCallback((id: SheetId) => {
    opener.current = document.activeElement instanceof HTMLElement ? document.activeElement : null
    setSheet(id)
  }, [])
  const closeSheet = useCallback(() => {
    setSheet(null)
    const el = opener.current
    if (el && el !== document.body) window.setTimeout(() => el.focus(), 0)
  }, [])
  const value = useMemo(() => ({ sheet, openSheet, closeSheet }), [sheet, openSheet, closeSheet])
  return <ShellContext.Provider value={value}>{children}</ShellContext.Provider>
}

export function useShell(): ShellValue {
  const ctx = useContext(ShellContext)
  if (!ctx) throw new Error('useShell must be used inside <ShellProvider>')
  return ctx
}
