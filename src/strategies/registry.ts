/**
 * Strategy registry. Strategies cross the worker boundary by id; `getStrategy` returns a fresh
 * instance (own internal state) every call.
 */
import type { Strategy, StrategyInfo } from '@/types'
import { BUILTIN_STRATEGY_IDS } from '@/types'
import { basicFlat, basicMartingale, hiloRamp, mimicDealer, neverBust } from './builtins'

export type StrategyFactory = () => Strategy

const factories = new Map<string, StrategyFactory>([
  ['basic-flat', basicFlat],
  ['hilo-1-8', hiloRamp],
  ['mimic-dealer', mimicDealer],
  ['never-bust', neverBust],
  ['basic-martingale', basicMartingale],
])

/** Register an extra strategy (later versions). Replaces an existing id. */
export function registerStrategy(id: string, factory: StrategyFactory): void {
  factories.set(id, factory)
}

/** Fresh instance of a strategy. Throws on an unknown id. */
export function getStrategy(id: string): Strategy {
  const f = factories.get(id)
  if (!f) throw new Error(`Unknown strategy id: ${id}`)
  return f()
}

/** True if `id` is registered. */
export const hasStrategy = (id: string): boolean => factories.has(id)

/** Serializable metadata, built-ins first in BUILTIN_STRATEGY_IDS order. */
export function listStrategies(): StrategyInfo[] {
  const ids = [...BUILTIN_STRATEGY_IDS, ...[...factories.keys()].filter((k) => !(BUILTIN_STRATEGY_IDS as readonly string[]).includes(k))]
  return ids.map((id) => {
    const s = getStrategy(id)
    return { id: s.id, name: s.name, description: s.description, countSystem: s.countSystem }
  })
}
