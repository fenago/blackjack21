/**
 * Shoes (ShoeProvider implementations). ADR 0002 / 0006.
 * - LocalShoe: seeded and reproducible (Lab, tests, `?shoe=local&seed=<n>`, Play fallback).
 * - ApiShoe: Deck of Cards API with retry, expiry recovery and LocalShoe fallback (Play).
 */
import type { ApiShoeOptions, RulesConfig, ShoeNotice, ShoeProvider } from '@/types'
import { ApiShoe } from './ApiShoe'
import { LocalShoe } from './LocalShoe'

export { LocalShoe } from './LocalShoe'
export { ApiShoe, ApiShoeError, type ApiShoeDeps } from './ApiShoe'
export { card, cards, deckCodes, shoeCards } from './cards'
export { sfc32, splitmix32, randInt, mixSeed, shuffleInPlace } from './rng'

/** Options for `createShoe`, mirroring the Play URL contract (`?shoe=local&seed=<n>`). */
export interface CreateShoeOptions {
  kind: 'api' | 'local'
  rules: Pick<RulesConfig, 'decks' | 'penetration'>
  /** Required for 'local' (determinism); used as the fallback seed for 'api' when given. */
  seed?: number | null
  onNotice?: (n: ShoeNotice) => void
  api?: Partial<ApiShoeOptions>
}

/** Convenience factory for the Play screen. */
export function createShoe(o: CreateShoeOptions): ShoeProvider {
  const { decks, penetration } = o.rules
  if (o.kind === 'local') return new LocalShoe({ decks, penetration, seed: o.seed ?? 21 })
  return new ApiShoe({
    decks, penetration, onNotice: o.onNotice,
    ...(o.seed != null ? { fallbackSeed: o.seed } : {}),
    ...o.api,
  })
}
