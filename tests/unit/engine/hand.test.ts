// @vitest-environment node
import { handValue, isNatural, pairRank, rankOf } from '@/engine'
import { card, cards, deckCodes } from '@/shoe'
import { sfc32, randInt } from '@/shoe'

describe('handValue', () => {
  it.each([
    [['AS', 'KD'], 21, true],
    [['AS', 'AD'], 12, true],
    [['AS', 'AD', '9C'], 21, true],
    [['AS', '6D'], 17, true],
    [['AS', '6D', 'KC'], 17, false],
    [['AS', 'AD', 'AC', 'AH', '6S'], 20, true],
    [['KS', 'QD', '2C'], 22, false],
    [['0H', '5S'], 15, false],
    [['AS', '2D', '4C'], 17, true],
    [['AS', 'AD', '5C'], 17, true],
    [['9S', '9D', 'AC', 'AH'], 20, false],
    [[], 0, false],
  ])('%j -> %i (soft %s)', (codes, total, soft) => {
    expect(handValue(cards(codes))).toEqual({ total, soft })
  })

  it('counts every ten-value code (0, J, Q, K) as 10', () => {
    for (const c of ['0S', 'JS', 'QS', 'KS']) expect(handValue([card(c)]).total).toBe(10)
  })

  it('never reports a soft total above 21 (random property test, 0-8 aces)', () => {
    const rng = sfc32(7)
    const deck = deckCodes()
    for (let i = 0; i < 20_000; i++) {
      const n = 1 + randInt(rng, 9)
      const hand = Array.from({ length: n }, () => card(deck[randInt(rng, 52)]))
      const v = handValue(hand)
      if (v.soft) expect(v.total).toBeLessThanOrEqual(21)
      const hard = hand.reduce((s, c) => s + (c.code[0] === 'A' ? 1 : 'JQK0'.includes(c.code[0]) ? 10 : Number(c.code[0])), 0)
      expect(v.total === hard || v.total === hard + 10).toBe(true)
    }
    for (let aces = 0; aces <= 8; aces++) {
      const v = handValue(cards(Array.from({ length: aces }, () => 'AS')))
      expect(v.total).toBe(aces === 0 ? 0 : aces + 10 <= 21 ? aces + 10 : aces)
    }
  })
})

describe('naturals and pairs', () => {
  it('A,K is a natural only when not from a split', () => {
    expect(isNatural(cards('AS', 'KD'))).toBe(true)
    expect(isNatural(cards('AS', 'KD'), true)).toBe(false)
    expect(isNatural(cards('AS', '5D', '5C'))).toBe(false)
  })

  it('treats any two ten-value cards as a pair of 10s', () => {
    expect(pairRank(cards('KS', 'QD'))).toBe('10')
    expect(pairRank(cards('0S', 'JD'))).toBe('10')
    expect(pairRank(cards('AS', 'AD'))).toBe('A')
    expect(pairRank(cards('8S', '8D'))).toBe('8')
    expect(pairRank(cards('8S', '9D'))).toBeNull()
    expect(pairRank(cards('8S', '8D', '8C'))).toBeNull()
  })

  it('maps codes to blackjack ranks', () => {
    expect(cards('AS', '2S', '9S', '0S', 'JS', 'QS', 'KS').map(rankOf)).toEqual(['A', '2', '9', '10', '10', '10', '10'])
  })
})
