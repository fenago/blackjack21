import type { StoredSession } from './types'

/** sessionStorage helpers (tab-scoped, so the passcode dies with the tab). Never throws. */
export const TEAM_KEYS = {
  passcode: 'bj21.team.passcode',
  sessions: 'bj21.team.sessions.v1',
  agent: 'bj21.team.agent',
} as const

function get(key: string): string | null {
  try {
    return window.sessionStorage.getItem(key)
  } catch {
    return null
  }
}
function set(key: string, value: string | null): void {
  try {
    if (value == null) window.sessionStorage.removeItem(key)
    else window.sessionStorage.setItem(key, value)
  } catch {
    /* storage unavailable: nothing persists across reloads */
  }
}

export const readPasscode = () => get(TEAM_KEYS.passcode) ?? ''
export const writePasscode = (v: string | null) => set(TEAM_KEYS.passcode, v)
export const readAgent = () => get(TEAM_KEYS.agent)
export const writeAgent = (slug: string) => set(TEAM_KEYS.agent, slug)

export function readSessions(): Record<string, StoredSession> {
  try {
    const parsed: unknown = JSON.parse(get(TEAM_KEYS.sessions) ?? '{}')
    if (!parsed || typeof parsed !== 'object') return {}
    const out: Record<string, StoredSession> = {}
    for (const [slug, v] of Object.entries(parsed as Record<string, unknown>)) {
      const s = v as Partial<StoredSession> | null
      if (s && typeof s.sessionId === 'string' && typeof s.branch === 'string') out[slug] = { sessionId: s.sessionId, branch: s.branch, consoleUrl: s.consoleUrl }
    }
    return out
  } catch {
    return {}
  }
}
export function writeSessions(map: Record<string, StoredSession>): void {
  set(TEAM_KEYS.sessions, JSON.stringify(map))
}
