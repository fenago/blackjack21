import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { useAnnouncer } from './useAnnouncer'

/**
 * Calm notices (MI-10). One toast at a time; queued while `hold` is true (a result banner is the
 * one blurred transient on screen, Ace decision 4). Auto-dismiss after 6 s unless it has an action.
 * Every toast is announced with the same copy when raised (AC-SR-07); focus never moves.
 */
export interface ToastInput {
  id?: string
  title: string
  body?: string
  tone?: 'info' | 'warning' | 'success'
  action?: { label: string; onClick: () => void }
}
interface Toast extends ToastInput {
  id: string
}
interface ToastValue {
  toast: (t: ToastInput) => void
  dismiss: () => void
  current: Toast | null
  setHold: (hold: boolean) => void
}
const ToastContext = createContext<ToastValue | null>(null)
let seq = 0

export function ToastProvider({ children }: { children: ReactNode }) {
  const { announce } = useAnnouncer()
  const [queue, setQueue] = useState<Toast[]>([])
  const [hold, setHold] = useState(false)
  const current = hold ? null : (queue[0] ?? null)

  const toast = useCallback(
    (t: ToastInput) => {
      const id = t.id ?? `toast-${++seq}`
      announce([t.title, t.body].filter(Boolean).join(' '))
      setQueue((q) => (q.some((x) => x.id === id) ? q : [...q, { ...t, id }]))
    },
    [announce],
  )
  const dismiss = useCallback(() => setQueue((q) => q.slice(1)), [])

  useEffect(() => {
    if (!current) return
    if (current.action) return
    const t = window.setTimeout(dismiss, 6000)
    return () => window.clearTimeout(t)
  }, [current, dismiss])

  const value = useMemo(() => ({ toast, dismiss, current, setHold }), [toast, dismiss, current])
  return <ToastContext.Provider value={value}>{children}</ToastContext.Provider>
}

export function useToasts(): ToastValue {
  const ctx = useContext(ToastContext)
  if (!ctx) throw new Error('useToasts must be used inside <ToastProvider>')
  return ctx
}
