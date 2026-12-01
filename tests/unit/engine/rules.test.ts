// @vitest-environment node
import {
  RULES_PRESETS, DEFAULT_RULES, DEFAULT_PRESET_ID, PLAY_DEFAULT_RULES, PLAY_DEFAULT_PRESET_ID, type HandOutcome,
} from '@/types'
import * as engine from '@/engine'

import { canDoubleValue, chartIdFor, dealerShouldHit, handValue, payout, validateRules } from '@/engine'
import { cards } from '@/shoe'
import { rules } from '../helpers'

describe('late-surrender preset and Play default', () => {
  const ls = RULES_PRESETS.find((p) => p.id === '6d-s17-das-ls-32')
  it('exists in RULES_PRESETS (so the Lab picker lists it) as the default rules plus late surrender', () => {
    expect(ls).toBeDefined()
    expect(ls!.rules).toEqual({ ...DEFAULT_RULES, surrender: 'late' })
    expect(ls!.label).toMatch(/late surrender/i)
    expect(validateRules(ls!.rules)).toEqual([])
  })
  it('PLAY_DEFAULT_RULES is that preset; DEFAULT_RULES and the Lab default stay surrender-off', () => {
    expect(PLAY_DEFAULT_PRESET_ID).toBe('6d-s17-das-ls-32')
    expect(PLAY_DEFAULT_RULES).toBe(ls!.rules)
    expect(DEFAULT_RULES.surrender).toBe('none')
    expect(DEFAULT_PRESET_ID).toBe('6d-s17-das-32')
    expect(RULES_PRESETS[0].rules).toBe(DEFAULT_RULES)
  })
  it('is re-exported from the engine barrel', () => {
    expect(engine.PLAY_DEFAULT_RULES).toBeDefined()
    expect(engine.PLAY_DEFAULT_RULES).toBe(PLAY_DEFAULT_RULES)
    expect(engine.PLAY_DEFAULT_PRESET_ID).toBe(PLAY_DEFAULT_PRESET_ID)
  })
})

describe('payout', () => {
  const r32 = rules()
  const r65 = rules({ blackjackPays: 1.2 })
  it.each<[HandOutcome, number, number, number]>([
    ['blackjack', 1, 1.5, 1.2],
    ['blackjack', 5, 7.5, 6],
    ['blackjack', 10, 15, 12],
    ['blackjack', 3, 4.5, 3.6],
    ['win', 2, 2, 2],
    ['push', 2, 0, 0],
    ['loss', 2, -2, -2],
    ['bust', 2, -2, -2],
    ['surrender', 5, -2.5, -2.5],
  ])('%s on a stake of %d pays %d at 3:2 and %d at 6:5 (exact)', (o, stake, at32, at65) => {
    expect(payout(o, stake, r32)).toBe(at32)
    expect(payout(o, stake, r65)).toBe(at65)
  })
})

describe('dealerShouldHit', () => {
  it.each([
    [['AS', '6D'], false, true],
    [['AS', '2D', '4C'], false, true],
    [['AS', 'AD', '5C'], false, true],
    [['0S', '7D'], false, false],
    [['0S', '6D'], true, true],
    [['0S', '8D'], false, false],
    [['AS', '7D'], false, false],
  ])('%j: S17 hits=%s, H17 hits=%s', (codes, s17, h17) => {
    const v = handValue(cards(codes))
    expect(dealerShouldHit(v, rules({ dealerHitsSoft17: false }))).toBe(s17)
    expect(dealerShouldHit(v, rules({ dealerHitsSoft17: true }))).toBe(h17)
  })
})

describe('canDoubleValue', () => {
  it('respects doubleOn and allows soft doubles only with any', () => {
    const v = (c: string[]) => handValue(cards(c))
    expect(canDoubleValue(v(['5S', '6D']), rules({ doubleOn: '10-11' }))).toBe(true)
    expect(canDoubleValue(v(['4S', '5D']), rules({ doubleOn: '10-11' }))).toBe(false)
    expect(canDoubleValue(v(['4S', '5D']), rules({ doubleOn: '9-11' }))).toBe(true)
    expect(canDoubleValue(v(['AS', '7D']), rules({ doubleOn: '9-11' }))).toBe(false)
    expect(canDoubleValue(v(['AS', '7D']), rules({ doubleOn: 'any' }))).toBe(true)
    expect(canDoubleValue(v(['0S', '7D']), rules({ doubleOn: 'any' }))).toBe(true)
  })
})

describe('validateRules', () => {
  it('accepts every preset with zero messages', () => {
    for (const p of RULES_PRESETS) expect(validateRules(p.rules)).toEqual([])
  })
  it('reports bad values without throwing', () => {
    const bad = { ...DEFAULT_RULES, decks: 3, penetration: 0.95, maxSplitHands: 5, blackjackPays: 2 } as never
    expect(validateRules(bad)).toHaveLength(4)
  })
  it('maps soft-17 rule to the right chart', () => {
    expect(chartIdFor(rules())).toBe('multi-deck-s17-das')
    expect(chartIdFor(rules({ dealerHitsSoft17: true }))).toBe('multi-deck-h17-das')
    expect(chartIdFor(rules({ blackjackPays: 1.2 }))).toBe('multi-deck-s17-das')
  })
})
