import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react'

/**
 * One polite `role="status"` live region for the app (Juni: one per screen; the shell renders one).
 * Re-announcing identical text works because a non-breaking space toggles at the end.
 */
interface AnnouncerValue {
  announce: (message: string) => void
}
const AnnouncerContext = createContext<AnnouncerValue>({ announce: () => {} })

export function AnnouncerProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState({ message: '', n: 0 })
  const announce = useCallback((message: string) => setState((s) => ({ message, n: s.n + 1 })), [])
  const value = useMemo(() => ({ announce }), [announce])
  return (
    <AnnouncerContext.Provider value={value}>
      {children}
      <div role="status" aria-live="polite" aria-atomic="true" className="sr-only" data-testid="live-region">
        {state.message}
        {state.n % 2 ? ' ' : ''}
      </div>
    </AnnouncerContext.Provider>
  )
}

export const useAnnouncer = () => useContext(AnnouncerContext)
