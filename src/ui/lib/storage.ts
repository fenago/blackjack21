/**
 * localStorage wrapped in try/catch with an in-memory fallback (states.md: storage-unavailable).
 */
const memory = new Map<string, string>()

export function readJson<T>(key: string, fallback: T): T {
  let raw: string | null = null
  try {
    raw = window.localStorage.getItem(key)
  } catch {
    raw = memory.get(key) ?? null
  }
  if (raw == null) return fallback
  try {
    return JSON.parse(raw) as T
  } catch {
    return fallback
  }
}

export function writeJson(key: string, value: unknown): void {
  const raw = JSON.stringify(value)
  memory.set(key, raw)
  try {
    window.localStorage.setItem(key, raw)
  } catch {
    /* storage unavailable: settings just don't persist */
  }
}

export function hasKey(key: string): boolean {
  try {
    return window.localStorage.getItem(key) != null
  } catch {
    return memory.has(key)
  }
}

export const STORAGE_KEYS = {
  prefs: 'bj21.prefs.v1',
  labConfig: 'bj21.lab.v1',
  intro: 'bj21.intro-dismissed.v1',
} as const
