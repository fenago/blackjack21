// Netlify Blobs store "team" (site-wide: survives redeploys and rollbacks).
// Key "ids.json" holds the environment and agent IDs written by setup.
import { getStore } from '@netlify/blobs'
import type { TeamIds } from './types.ts'

export const STORE_NAME = 'team'
export const IDS_KEY = 'ids.json'

export interface KVStore {
  getJSON<T>(key: string): Promise<T | null>
  setJSON(key: string, value: unknown): Promise<void>
}

export function createBlobStore(): KVStore {
  // Strong consistency: setup writes then status reads immediately after.
  const store = getStore({ name: STORE_NAME, consistency: 'strong' })
  return {
    async getJSON<T>(key: string) {
      return (await store.get(key, { type: 'json' })) as T | null
    },
    async setJSON(key: string, value: unknown) {
      await store.setJSON(key, value)
    },
  }
}

export function emptyIds(): TeamIds {
  return { schemaVersion: 1, agents: {} }
}

export async function loadIds(store: KVStore): Promise<TeamIds> {
  const ids = await store.getJSON<TeamIds>(IDS_KEY)
  if (!ids || ids.schemaVersion !== 1 || typeof ids.agents !== 'object' || ids.agents === null) return emptyIds()
  return ids
}
