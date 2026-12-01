import { useCallback, useMemo, useState } from 'react'
import { DEFAULT_LIMITS, DEFAULT_PRESET_ID, DEFAULT_SEED, RULES_PRESETS, type RulesPresetId, type SimConfig } from '@/types'
import { hasKey, readJson, STORAGE_KEYS, writeJson } from '@/ui/lib/storage'

export interface LabForm {
  presetId: RulesPresetId
  /** Selection order = series order (S1 = first selected) and baseline = first. */
  strategyIds: string[]
  hands: number
  seedText: string
}

export const DEFAULT_LAB_FORM: LabForm = {
  presetId: DEFAULT_PRESET_ID,
  strategyIds: ['basic-flat', 'hilo-1-8'],
  hands: 100_000,
  seedText: String(DEFAULT_SEED),
}

/** Lab chart starts here; the chart plots bankroll minus this (net units). Bankroll is unlimited (D5). */
export const LAB_STARTING_BANKROLL = 1000

export const MIN_STRATEGIES = 2
export const MAX_STRATEGIES = 4

export function parseSeed(text: string): number | null {
  const t = text.trim()
  if (!/^-?\d+$/.test(t)) return null
  const n = Number(t)
  return Number.isSafeInteger(n) && n >= -2147483648 && n <= 4294967295 ? n : null
}

export function toSimConfig(form: LabForm): SimConfig | null {
  const seed = parseSeed(form.seedText)
  const preset = RULES_PRESETS.find((p) => p.id === form.presetId)
  if (seed === null || !preset || form.strategyIds.length < MIN_STRATEGIES || form.strategyIds.length > MAX_STRATEGIES) return null
  return {
    rules: preset.rules,
    strategyIds: [...form.strategyIds],
    hands: form.hands,
    seed,
    startingBankroll: LAB_STARTING_BANKROLL,
    baseUnit: 1,
    limits: DEFAULT_LIMITS,
    seriesPoints: 500,
  }
}

/** Lab form state, persisted (try/catch) so the setup is prefilled next visit. */
export function useLabConfig() {
  const [hadSaved] = useState(() => hasKey(STORAGE_KEYS.labConfig))
  const [form, setForm] = useState<LabForm>(() => ({ ...DEFAULT_LAB_FORM, ...readJson<Partial<LabForm>>(STORAGE_KEYS.labConfig, {}) }))
  const update = useCallback((patch: Partial<LabForm>) => {
    setForm((f) => {
      const next = { ...f, ...patch }
      writeJson(STORAGE_KEYS.labConfig, next)
      return next
    })
  }, [])
  const config = useMemo(() => toSimConfig(form), [form])
  return { form, update, config, hadSaved } as const
}
