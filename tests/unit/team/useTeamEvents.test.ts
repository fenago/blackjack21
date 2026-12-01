import { act, renderHook } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createTeamApi } from '@/ui/team/api'
import type { SessionStatus, TeamEvent } from '@/ui/team/types'
import { KICK_WINDOW_MS, POLL_FAST_MS, POLL_SLOW_MS, useTeamEvents } from '@/ui/team/useTeamEvents'

/** Fake backend: `status` is whatever the test sets; each call can hand out new events. */
function backend() {
  const state = { status: 'running' as SessionStatus, queue: [] as TeamEvent[], code: 200 }
  let n = 0
  const calls: { url: string; passcode: string | null }[] = []
  const fetchMock = vi.fn(async (url: string, init?: RequestInit) => {
    calls.push({ url, passcode: new Headers(init?.headers).get('x-team-passcode') })
    if (state.code !== 200) return new Response(JSON.stringify({ error: 'nope' }), { status: state.code })
    const events = state.queue.splice(0)
    return new Response(JSON.stringify({ status: state.status, events }), { status: 200, headers: { 'content-type': 'application/json' } })
  })
  const push = (kind: TeamEvent['kind'], text = 'x') => state.queue.push({ id: `ev${++n}`, createdAt: '', kind, text, agent: 'Ace' })
  return { state, calls, fetchMock, push, api: createTeamApi(() => 'secret', fetchMock) }
}

let visibility: DocumentVisibilityState = 'visible'
const setVisibility = (v: DocumentVisibilityState) => {
  visibility = v
  document.dispatchEvent(new Event('visibilitychange'))
}

const tick = (ms: number) => act(async () => {
  await vi.advanceTimersByTimeAsync(ms)
})

beforeEach(() => {
  vi.useFakeTimers()
  visibility = 'visible'
  Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => visibility })
})
afterEach(() => {
  vi.useRealTimers()
})

describe('useTeamEvents polling', () => {
  it('polls at once, then every 1.5 s while running, passing after=<lastId> and the passcode', async () => {
    const b = backend()
    b.push('user', 'hi')
    b.push('agent_text', 'hello')
    const { result } = renderHook(() => useTeamEvents(b.api, 'sess 1'))
    await tick(0)
    expect(b.calls).toHaveLength(1)
    expect(b.calls[0].url).toBe('/api/team/sessions/sess%201/events')
    expect(b.calls[0].passcode).toBe('secret')
    expect(result.current.events).toHaveLength(2)
    expect(result.current.status).toBe('running')

    await tick(POLL_FAST_MS - 1)
    expect(b.calls).toHaveLength(1)
    await tick(1)
    expect(b.calls).toHaveLength(2)
    expect(b.calls[1].url).toBe('/api/team/sessions/sess%201/events?after=ev2')
  })

  it('slows to 10 s when idle and reports the settle once', async () => {
    const b = backend()
    const onSettled = vi.fn()
    renderHook(() => useTeamEvents(b.api, 's', { onSettled }))
    await tick(0)
    b.state.status = 'idle'
    await tick(POLL_FAST_MS)
    expect(onSettled).toHaveBeenCalledWith('idle')
    const before = b.calls.length
    await tick(POLL_FAST_MS * 3)
    expect(b.calls).toHaveLength(before)
    await tick(POLL_SLOW_MS - POLL_FAST_MS * 3)
    expect(b.calls).toHaveLength(before + 1)
    expect(onSettled).toHaveBeenCalledTimes(1)
  })

  it('polls fast after a send (kick) even before the session reports running, then slows down', async () => {
    const b = backend()
    b.state.status = 'idle'
    const { result } = renderHook(() => useTeamEvents(b.api, 's'))
    await tick(0)
    const start = b.calls.length
    act(() => result.current.kick())
    await tick(0)
    expect(b.calls).toHaveLength(start + 1) // immediate poll
    await tick(POLL_FAST_MS)
    expect(b.calls).toHaveLength(start + 2) // still idle, but within the kick window: fast
    // the window ends without the agent ever running -> back to slow
    await tick(KICK_WINDOW_MS)
    const after = b.calls.length
    await tick(POLL_FAST_MS * 2)
    expect(b.calls).toHaveLength(after)
  })

  it('only reports events that arrive after the first load as new', async () => {
    const b = backend()
    b.push('agent_text', 'old')
    const onNewEvents = vi.fn()
    renderHook(() => useTeamEvents(b.api, 's', { onNewEvents }))
    await tick(0)
    expect(onNewEvents).not.toHaveBeenCalled()
    b.push('agent_text', 'fresh')
    await tick(POLL_FAST_MS)
    expect(onNewEvents).toHaveBeenCalledTimes(1)
    expect(onNewEvents.mock.calls[0][0][0].text).toBe('fresh')
  })

  it('stops while the tab is hidden and polls right away when it is visible again', async () => {
    const b = backend()
    renderHook(() => useTeamEvents(b.api, 's'))
    await tick(0)
    act(() => setVisibility('hidden'))
    const hiddenAt = b.calls.length
    await tick(POLL_SLOW_MS * 3)
    expect(b.calls).toHaveLength(hiddenAt)
    act(() => setVisibility('visible'))
    await tick(0)
    expect(b.calls).toHaveLength(hiddenAt + 1)
  })

  it('stops on 401 and asks for the passcode again', async () => {
    const b = backend()
    b.state.code = 401
    const onUnauthorized = vi.fn()
    renderHook(() => useTeamEvents(b.api, 's', { onUnauthorized }))
    await tick(0)
    expect(onUnauthorized).toHaveBeenCalledTimes(1)
    await tick(POLL_SLOW_MS * 2)
    expect(b.calls).toHaveLength(1)
  })

  it('stops once the session has ended or hit its budget', async () => {
    const b = backend()
    b.state.status = 'budget_reached'
    const { result } = renderHook(() => useTeamEvents(b.api, 's'))
    await tick(0)
    expect(result.current.status).toBe('budget_reached')
    await tick(POLL_SLOW_MS * 2)
    expect(b.calls).toHaveLength(1)
  })

  it('shows a friendly error (no raw body) and keeps polling slowly', async () => {
    const b = backend()
    b.state.code = 500
    const { result } = renderHook(() => useTeamEvents(b.api, 's'))
    await tick(0)
    expect(result.current.error).toBe('nope')
    b.fetchMock.mockRejectedValueOnce(new TypeError('Failed to fetch'))
    await tick(POLL_SLOW_MS)
    expect(result.current.error).toMatch(/Can't reach the team service/)
    b.state.code = 200
    await tick(POLL_SLOW_MS)
    expect(result.current.error).toBeNull()
  })

  it('does nothing without a session', async () => {
    const b = backend()
    renderHook(() => useTeamEvents(b.api, null))
    await tick(POLL_SLOW_MS)
    expect(b.calls).toHaveLength(0)
  })
})
