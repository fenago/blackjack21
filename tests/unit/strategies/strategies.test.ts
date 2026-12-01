// @vitest-environment node
import type { Action, BetContext, RoundContext, RulesConfig } from '@/types'
import { BUILTIN_STRATEGY_IDS, DEFAULT_LIMITS, DEFAULT_RULES, NO_COUNT } from '@/types'
import { HiLoCounter, decisionContext } from '@/engine'
import { LocalShoe } from '@/shoe'
import { coachAdvice, coachAction, getStrategy, isBasicMove, listStrategies, rampUnits } from '@/strategies'
import { playRound } from '@/sim/runner'
import { play, rules } from '../helpers'

const betCtx = (patch: Partial<BetContext> = {}): BetContext => ({
  rules: DEFAULT_RULES, limits: DEFAULT_LIMITS, count: NO_COUNT, bankroll: null, baseUnit: 1,
  lastResult: null, lastNet: null, lastBet: null, ...patch,
})

const ctxOf = (codes: string[], r = rules()): RoundContext => decisionContext(play(codes, [], r).state)!

describe('registry', () => {
  it('lists the five built-ins in contract order with metadata', () => {
    const list = listStrategies()
    expect(list.map((s) => s.id)).toEqual([...BUILTIN_STRATEGY_IDS])
    expect(list.find((s) => s.id === 'hilo-1-8')!.countSystem).toBe('hilo')
    for (const s of list) expect(s.name.length > 0 && s.description.length > 0).toBe(true)
    expect(JSON.parse(JSON.stringify(list))).toEqual(list) // structured-clone safe
  })
  it('returns a fresh instance each time and throws on unknown ids', () => {
    expect(getStrategy('basic-flat')).not.toBe(getStrategy('basic-flat'))
    expect(() => getStrategy('nope')).toThrow(/Unknown strategy/)
  })
})

describe('betting', () => {
  it('Hi-Lo 1-8 ramp by truncated true count', () => {
    expect([-3, 0, 1, 2, 3, 4, 5, 9].map((tc) => rampUnits(tc))).toEqual([1, 1, 1, 2, 4, 6, 8, 8])
    const s = getStrategy('hilo-1-8')
    expect(s.bet(betCtx({ count: { ...NO_COUNT, system: 'hilo', trueCount: 3 }, baseUnit: 5 }))).toBe(20)
  })

  it('Martingale: 1 after a win, x2 after a loss, same after a push, resets past the table max', () => {
    const m = getStrategy('basic-martingale')
    expect(m.bet(betCtx())).toBe(1)
    expect(m.bet(betCtx({ lastResult: 'loss', lastBet: 4, lastNet: -4 }))).toBe(8)
    expect(m.bet(betCtx({ lastResult: 'push', lastBet: 4, lastNet: 0 }))).toBe(4)
    expect(m.bet(betCtx({ lastResult: 'win', lastBet: 64, lastNet: 64 }))).toBe(1)
    expect(m.report!()).toEqual({ progressionBusts: 0 })
    expect(m.bet(betCtx({ lastResult: 'loss', lastBet: 256, lastNet: -256 }))).toBe(1) // 512 > 500
    expect(m.bet(betCtx({ lastResult: 'loss', lastBet: 8, lastNet: -8, bankroll: 10 }))).toBe(1) // 16 > bankroll
    expect(m.report!()).toEqual({ progressionBusts: 2 })
    m.reset!()
    expect(m.report!()).toEqual({ progressionBusts: 0 })
  })

  it('flat strategies bet one base unit', () => {
    for (const id of ['basic-flat', 'mimic-dealer', 'never-bust']) expect(getStrategy(id).bet(betCtx({ baseUnit: 5 }))).toBe(5)
  })
})

describe('playing rules', () => {
  it('Mimic the Dealer never doubles or splits and follows the table soft-17 rule', () => {
    const m = getStrategy('mimic-dealer')
    expect(m.decide(ctxOf(['5S', '6H', '6D', '0C']))).toBe('hit') // 11: no double
    expect(m.decide(ctxOf(['8S', '6H', '8D', '0C']))).toBe('hit') // 8,8: no split
    expect(m.decide(ctxOf(['AS', '6H', 'AD', '0C']))).toBe('hit') // A,A soft 12
    expect(m.decide(ctxOf(['AS', '9H', '6D', '0C']))).toBe('stand') // soft 17, S17
    expect(m.decide(ctxOf(['AS', '9H', '6D', '0C'], rules({ dealerHitsSoft17: true })))).toBe('hit')
    expect(m.decide(ctxOf(['0S', '9H', '7D', '0C']))).toBe('stand')
  })

  it('Never Bust stands on hard 12+ where basic hits, otherwise plays basic', () => {
    const nb = getStrategy('never-bust')
    expect(nb.decide(ctxOf(['0S', '0H', '6D', '0C']))).toBe('stand') // 16 v 10
    expect(nb.decide(ctxOf(['0S', '2H', '2D', '0C']))).toBe('stand') // 12 v 2
    expect(nb.decide(ctxOf(['6S', '7H', '6D', '0C']))).toBe('stand') // 6,6 v 7 (chart H)
    expect(nb.decide(ctxOf(['5S', '6H', '6D', '0C']))).toBe('double') // 11 v 6
    expect(nb.decide(ctxOf(['AS', '0H', '6D', '0C']))).toBe('hit') // soft 17 v 10
    expect(nb.decide(ctxOf(['8S', '0H', '8D', '0C']))).toBe('split')
  })

  it('basic strategy follows the chart for the table rules', () => {
    const b = getStrategy('basic-flat')
    expect(b.decide(ctxOf(['5S', 'AH', '6D', '9C']))).toBe('hit') // 11 v A, S17
    expect(b.decide(ctxOf(['5S', 'AH', '6D', '9C'], rules({ dealerHitsSoft17: true })))).toBe('double') // H17
  })

  describe('basic strategy uses Rh/Rs/Rp only when late surrender is allowed', () => {
    const b = getStrategy('basic-flat')
    const ls = rules({ surrender: 'late' })
    const lsH17 = rules({ surrender: 'late', dealerHitsSoft17: true })
    const h17 = rules({ dealerHitsSoft17: true })
    const cases: [string, string[], RulesConfig, Action][] = [
      // [note, cards, rules, expected]
      ['S17 16 v 10 Rh', ['0S', '0H', '6D', '7C'], ls, 'surrender'],
      ['S17 16 v 9 Rh', ['0S', '9H', '6D', '7C'], ls, 'surrender'],
      ['S17 16 v A Rh', ['0S', 'AH', '6D', '7C'], ls, 'surrender'],
      ['S17 15 v 10 Rh', ['0S', '0H', '5D', '7C'], ls, 'surrender'],
      ['S17 15 v A is H', ['0S', 'AH', '5D', '7C'], ls, 'hit'],
      ['S17 8,8 v 10 is P, not surrender', ['8S', '0H', '8D', '7C'], ls, 'split'],
      ['S17 8,8 v A is P', ['8S', 'AH', '8D', '7C'], ls, 'split'],
      ['H17 17 v A Rs', ['0S', 'AH', '7D', '7C'], lsH17, 'surrender'],
      ['H17 15 v A Rh', ['0S', 'AH', '5D', '7C'], lsH17, 'surrender'],
      ['H17 8,8 v A Rp', ['8S', 'AH', '8D', '7C'], lsH17, 'surrender'],
      ['no LS: Rh -> H', ['0S', '0H', '6D', '7C'], rules(), 'hit'],
      ['no LS: Rs -> S', ['0S', 'AH', '7D', '7C'], h17, 'stand'],
      ['no LS: Rp -> P', ['8S', 'AH', '8D', '7C'], h17, 'split'],
    ]
    it.each(cases)('%s', (_note, codes, r, expected) => {
      expect(b.decide(ctxOf(codes, r))).toBe(expected)
    })
    it('collapses Rh to hit after a hit (3-card 16 v 10)', () => {
      const s = play(['0S', '0H', '4D', '7C', '2H'], ['hit'], ls).state
      expect(s.hands[0].total).toBe(16)
      expect(b.decide(decisionContext(s)!)).toBe('hit')
    })
    it('collapses Rh to hit on a split hand (8,8 v 10 after split, no resplit room)', () => {
      const s = play(['8S', '0H', '8D', '7C', '8H'], ['split'], rules({ surrender: 'late', maxSplitHands: 2 })).state
      const ctx = decisionContext(s)!
      expect(ctx.hand).toMatchObject({ total: 16, fromSplit: true, canSplit: false, canSurrender: false })
      expect(b.decide(ctx)).toBe('hit')
    })
  })
})

describe('invariants on identical seeded shoes', () => {
  it('I-1: Hi-Lo and Martingale results = bet x the flat result, round by round (same cards)', () => {
    const r = DEFAULT_RULES
    const lanes = ['basic-flat', 'hilo-1-8', 'basic-martingale'].map((id) => {
      const strategy = getStrategy(id)
      return {
        strategy, shoe: new LocalShoe({ decks: 6, penetration: 0.75, seed: 99 }),
        counter: strategy.countSystem === 'hilo' ? new HiLoCounter() : null,
        last: { lastResult: null as 'win' | 'loss' | 'push' | null, lastNet: null as number | null, lastBet: null as number | null },
      }
    })
    let bigBets = 0
    for (let i = 0; i < 30_000; i++) {
      const res = lanes.map((l) => {
        const x = playRound(l.strategy, l.shoe, l.counter, r, { limits: DEFAULT_LIMITS, baseUnit: 1, ...l.last })
        l.last = { lastResult: x.net > 0 ? 'win' : x.net < 0 ? 'loss' : 'push', lastNet: x.net, lastBet: x.bet }
        return x
      })
      const flat = res[0]
      for (const x of res.slice(1)) {
        expect(x.result.cardsSeen.map((c) => c.code)).toEqual(flat.result.cardsSeen.map((c) => c.code))
        expect(Math.abs(x.net - x.bet * flat.net)).toBeLessThan(1e-9)
        if (x.bet > 1) bigBets++
      }
    }
    expect(bigBets).toBeGreaterThan(1000) // the invariant was exercised with real bet variation
  })
})

describe('coach', () => {
  it('gives the chart move with a label, or null when no decision is pending', () => {
    expect(coachAdvice(play(['0S', '0H', '6D', '0C']).state)).toMatchObject({ action: 'hit', handLabel: 'Hard 16', table: 'hard', row: '16', upcard: '10', cell: 'Rh' })
    expect(coachAction(play(['0S', '0H', '6D', '0C'], [], rules({ surrender: 'late' })).state)).toBe('surrender')
    expect(coachAdvice(play(['8S', '6H', '8D', '0C']).state)).toMatchObject({ action: 'split', handLabel: 'Pair of 8s' })
    expect(coachAdvice(play(['AS', '6H', 'AD', '0C']).state)).toMatchObject({ action: 'split', handLabel: 'Pair of aces' })
    expect(coachAdvice(play(['AS', '3H', '2D', '0C']).state)).toMatchObject({ table: 'soft', row: '13', action: 'hit', handLabel: 'Soft 13' })
  })

  it('collapses Ds to stand on a three-card soft 18 and D to hit when the bankroll is short', () => {
    const s = play(['AS', '3H', '2D', '0C', '5S'], ['hit']).state // A,2,5 = soft 18 v 3
    expect(coachAdvice(s)).toMatchObject({ cell: 'Ds', action: 'stand', handLabel: 'Soft 18' })
    const eleven = play(['5S', '6H', '6D', '0C'], [], rules(), 10).state
    expect(coachAction(eleven, 100)).toBe('double')
    expect(coachAction(eleven, 15)).toBe('hit')
    expect(isBasicMove(eleven, 'double')).toBe(true)
    expect(isBasicMove(eleven, 'stand')).toBe(false)
  })

  it('returns null outside a decision', () => {
    expect(coachAdvice(play(['AS', '6H', 'KD', '6C']).state)).toBeNull() // settled natural
    expect(coachAdvice(play(['0S', '0H', '8D', '9C'], ['stand']).state)).toBeNull() // settled
  })
})
