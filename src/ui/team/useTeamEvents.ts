import { useCallback, useEffect, useRef, useState } from 'react'
import { errorMessage, TeamAuthError, type TeamApi } from './api'
import { mergeEvents } from './grouping'
import type { SessionStatus, TeamEvent } from './types'

/**
 * Polls GET /api/team/sessions/:id/events?after=<lastId>.
 * - every 1.5 s while the session is running, and for a while after a send/confirm (`kick()`),
 *   because the session may still report idle for a moment before the agent starts;
 * - every 10 s otherwise (idle, waiting for you);
 * - not at all while the tab is hidden (an immediate poll when it becomes visible again),
 *   or once the session is terminated or out of budget.
 */
export const POLL_FAST_MS = 1500
export const POLL_SLOW_MS = 10_000
/** How long a kick keeps fast polling if the session never reports `running`. */
export const KICK_WINDOW_MS = 20_000

const ACTIVE: ReadonlySet<SessionStatus> = new Set(['running'])
const FINAL: ReadonlySet<SessionStatus> = new Set(['terminated', 'budget_reached'])

export interface TeamEventsOptions {
  onUnauthorized?: () => void
  /** The session went from working to idle / waiting (e.g. refresh the Changes panel). */
  onSettled?: (status: SessionStatus) => void
  /** Events that arrived after the first load (not the backlog when a conversation resumes). */
  onNewEvents?: (events: TeamEvent[]) => void
}

export interface TeamEventsState {
  events: TeamEvent[]
  status: SessionStatus | null
  error: string | null
  loaded: boolean
}

const EMPTY: TeamEventsState = { events: [], status: null, error: null, loaded: false }

export function useTeamEvents(api: TeamApi | null, sessionId: string | null, options: TeamEventsOptions = {}) {
  const [state, setState] = useState<TeamEventsState>(EMPTY)
  const opts = useRef(options)
  opts.current = options

  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const gen = useRef(0)
  const lastId = useRef<string | null>(null)
  const status = useRef<SessionStatus | null>(null)
  const fastUntil = useRef(0)
  const sawActiveSinceKick = useRef(false)
  const inFlight = useRef(false)
  const again = useRef(false)
  const stopped = useRef(false)
  const pollRef = useRef<() => void>(() => {})

  const clear = () => {
    if (timer.current != null) clearTimeout(timer.current)
    timer.current = null
  }

  const schedule = useCallback((ms: number) => {
    clear()
    if (stopped.current) return
    if (typeof document !== 'undefined' && document.visibilityState === 'hidden') return
    timer.current = setTimeout(() => pollRef.current(), ms)
  }, [])

  const nextDelay = () => {
    const s = status.current
    if (s && ACTIVE.has(s)) return POLL_FAST_MS
    if (Date.now() < fastUntil.current) return POLL_FAST_MS
    return POLL_SLOW_MS
  }

  const poll = useCallback(async () => {
    if (!api || !sessionId || stopped.current) return
    if (inFlight.current) {
      again.current = true
      return
    }
    clear()
    const myGen = gen.current
    inFlight.current = true
    try {
      const res = await api.events(sessionId, lastId.current)
      if (myGen !== gen.current) return
      const prevStatus = status.current
      const firstLoad = prevStatus === null && lastId.current === null
      const incoming = Array.isArray(res.events) ? res.events : []
      if (incoming.length) lastId.current = incoming[incoming.length - 1].id
      status.current = res.status
      if (ACTIVE.has(res.status)) sawActiveSinceKick.current = true
      else if (sawActiveSinceKick.current) fastUntil.current = 0 // it ran and finished: slow down now
      setState((s) => ({ events: mergeEvents(s.events, incoming), status: res.status, error: null, loaded: true }))
      if (!firstLoad && incoming.length) opts.current.onNewEvents?.(incoming)
      if (prevStatus && ACTIVE.has(prevStatus) && !ACTIVE.has(res.status)) opts.current.onSettled?.(res.status)
      if (FINAL.has(res.status)) stopped.current = true
    } catch (err) {
      if (myGen !== gen.current) return
      if (err instanceof TeamAuthError) {
        stopped.current = true
        opts.current.onUnauthorized?.()
        return
      }
      setState((s) => ({ ...s, error: errorMessage(err), loaded: true }))
    } finally {
      if (myGen === gen.current) {
        inFlight.current = false
        if (again.current) {
          again.current = false
          schedule(0)
        } else schedule(nextDelay())
      }
    }
  }, [api, sessionId, schedule])
  pollRef.current = () => void poll()

  // New session (or api): reset and load from the start.
  useEffect(() => {
    gen.current++
    clear()
    lastId.current = null
    status.current = null
    fastUntil.current = 0
    sawActiveSinceKick.current = false
    inFlight.current = false
    again.current = false
    stopped.current = false
    setState(EMPTY)
    if (api && sessionId) pollRef.current()
    return () => {
      gen.current++
      clear()
    }
  }, [api, sessionId])

  // Stop while hidden; poll immediately when visible again.
  useEffect(() => {
    const onVis = () => {
      if (document.visibilityState === 'hidden') clear()
      else if (api && sessionId && !stopped.current) pollRef.current()
    }
    document.addEventListener('visibilitychange', onVis)
    return () => document.removeEventListener('visibilitychange', onVis)
  }, [api, sessionId])

  /** Call after a send, confirm or interrupt: poll now, then fast until the agent settles. */
  const kick = useCallback(() => {
    fastUntil.current = Date.now() + KICK_WINDOW_MS
    sawActiveSinceKick.current = false
    stopped.current = false
    pollRef.current()
  }, [])

  return { ...state, kick } as const
}
