import { BUILTIN_STRATEGY_IDS, DEFAULT_RULES, RULES_PRESETS } from '@/types'

// Placeholder (Kai scaffold): proves Vitest, the @/ alias and the contracts module load.
describe('scaffold', () => {
  it('exposes the project default rules from CLAUDE.md', () => {
    expect(DEFAULT_RULES).toMatchObject({
      decks: 6,
      dealerHitsSoft17: false,
      doubleAfterSplit: true,
      doubleOn: 'any',
      surrender: 'none',
      blackjackPays: 1.5,
      dealerPeeks: true,
      maxSplitHands: 4,
      resplitAces: false,
      penetration: 0.75,
    })
  })

  it('has unique preset and strategy ids', () => {
    expect(new Set(RULES_PRESETS.map((p) => p.id)).size).toBe(RULES_PRESETS.length)
    expect(new Set(BUILTIN_STRATEGY_IDS).size).toBe(BUILTIN_STRATEGY_IDS.length)
  })
})
