import type { FetchLike } from './api'

/** Mock mode is only compiled in for `vite dev` or a build made with VITE_TEAM_MOCK=1. */
export const MOCK_ALLOWED: boolean = import.meta.env.DEV || import.meta.env.VITE_TEAM_MOCK === '1'

export function mockModeFrom(search: string): string | null {
  if (!MOCK_ALLOWED) return null
  const v = new URLSearchParams(search).get('mock')
  return v && v !== '0' ? v : null
}

/** The fetch the Team API should use: the real one, or the canned backend for ?mock=1. */
export async function resolveTeamFetch(mode: string | null): Promise<FetchLike> {
  if (MOCK_ALLOWED && mode) {
    const { createMockFetch } = await import('./mock')
    return createMockFetch(mode)
  }
  return (input, init) => fetch(input, init)
}
