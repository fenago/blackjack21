// @vitest-environment node
import type { RoundState } from '@/types'
import {
  affordableActions, createRound, decisionContext, handValue, isDecisionPending, step, visibleCards,
} from '@/engine'
import { cards } from '@/shoe'
import { codesOf, play, rules } from '../helpers'

const outcomes = (s: RoundState) => s.result!.hands.map((h) => h.outcome)

describe('betting and dealing', () => {
  it('asks for 4 cards and deals P, D-up, P, D-hole', () => {
    const s0 = step(createRound(rules()), { type: 'bet', amount: 10 })
    expect(s0).toMatchObject({ phase: 'dealing', cardsNeeded: 4, baseBet: 10 })
    const s = step(s0, { type: 'cards', cards: cards('5H', '9S', '6D', '7C') })
    expect(codesOf(s.hands[0].cards)).toEqual(['5H', '6D'])
    expect(codesOf(s.dealer.cards)).toEqual(['9S', '7C'])
    expect(s.phase).toBe('playerTurn')
    expect(s.legalActions).toEqual(['hit', 'stand', 'double'])
  })

  it('keeps the hole card hidden: visible value is the upcard only, no blackjack flag', () => {
    const { state } = play(['5H', '9S', '6D', '7C'])
    expect(state.dealer.holeCardHidden).toBe(true)
    expect(state.dealer.visible).toEqual({ total: 9, soft: false })
    expect(codesOf(visibleCards(state))).toEqual(['5H', '6D', '9S'])
  })

  it('returns the same state for illegal events (never throws)', () => {
    const s = createRound(rules())
    expect(step(s, { type: 'action', action: 'hit' })).toBe(s)
    expect(step(s, { type: 'cards', cards: cards('AS') })).toBe(s)
    expect(step(s, { type: 'bet', amount: 0 })).toBe(s)
    expect(step(s, { type: 'bet', amount: Number.NaN })).toBe(s)
    expect(step(s, { type: 'next' })).toBe(s)
    const d = step(s, { type: 'bet', amount: 1 })
    expect(step(d, { type: 'cards', cards: cards('AS', '2S') })).toBe(d) // wrong count
    expect(step(d, { type: 'bet', amount: 5 })).toBe(d)
    const { state } = play(['0H', '9S', '6D', '7C'])
    expect(step(state, { type: 'action', action: 'split' })).toBe(state)
    const hit = step(state, { type: 'action', action: 'hit' })
    expect(step(hit, { type: 'action', action: 'stand' })).toBe(hit) // waiting for a card
  })

  it("'next' starts a fresh betting round after settlement", () => {
    const { state } = play(['0H', '9S', '0D', '8C'], ['stand'])
    expect(state.phase).toBe('settled')
    expect(step(state, { type: 'next' })).toMatchObject({ phase: 'betting', hands: [], baseBet: 0, result: null })
  })
})

describe('naturals and the dealer peek', () => {
  it('pays a player natural 3:2 at once; the dealer does not draw', () => {
    const { state } = play(['AS', '6H', 'KD', '6C'], [], rules(), 10)
    expect(state.phase).toBe('settled')
    expect(state.dealer.cards).toHaveLength(2)
    expect(state.dealer.holeCardHidden).toBe(false)
    expect(state.result).toMatchObject({ net: 15, wagered: 10, dealerBlackjack: false })
    expect(outcomes(state)).toEqual(['blackjack'])
  })

  it('pays a natural 6:5 exactly (6 on 5, 12 on 10)', () => {
    expect(play(['AS', '6H', 'KD', '6C'], [], rules({ blackjackPays: 1.2 }), 5).state.result!.net).toBe(6)
    expect(play(['AS', '6H', 'KD', '6C'], [], rules({ blackjackPays: 1.2 }), 10).state.result!.net).toBe(12)
    expect(play(['AS', '6H', 'KD', '6C'], [], rules(), 5).state.result!.net).toBe(7.5)
  })

  it('player natural vs dealer natural is a push', () => {
    const { state } = play(['AS', 'AH', 'KD', 'QC'])
    expect(outcomes(state)).toEqual(['push'])
    expect(state.result).toMatchObject({ net: 0, dealerBlackjack: true })
  })

  it.each([['AH', 'KC'], ['KH', 'AC']])('peek with %s up: dealer natural ends the round before any action (-1 only)', (up, hole) => {
    const { state } = play(['0S', up, '9D', hole])
    expect(state.phase).toBe('settled')
    expect(state.legalActions).toEqual([])
    expect(state.result).toMatchObject({ net: -1, wagered: 1, dealerBlackjack: true })
    expect(state.dealer.holeCardHidden).toBe(false)
    expect(state.dealer.isBlackjack).toBe(true)
  })

  it('no peek and no blackjack possible with a 2-9 upcard: player acts', () => {
    const { state } = play(['0S', '9H', '9D', 'AC'])
    expect(state.phase).toBe('playerTurn')
  })

  it('dealer with A up but no natural: play continues and the hole card stays hidden', () => {
    const { state } = play(['0S', 'AH', '6D', '5C'])
    expect(state.phase).toBe('playerTurn')
    expect(state.dealer.holeCardHidden).toBe(true)
    expect(state.dealer.visible).toEqual({ total: 11, soft: true })
  })
})

describe('hit, stand, bust', () => {
  it('a hand that reaches 21 by hitting stands automatically (and is not a natural)', () => {
    const { state } = play(['5S', '9H', '6D', '8C', '0H', '0D'], ['hit'])
    // player 5+6+10 = 21 -> auto stand; dealer 9+8 = 17 stands
    expect(state.phase).toBe('settled')
    expect(state.hands[0]).toMatchObject({ total: 21, isBlackjack: false, status: 'stood' })
    expect(outcomes(state)).toEqual(['win'])
    expect(state.result!.net).toBe(1)
  })

  it('player bust loses and the dealer does not draw when no hand is live', () => {
    const { state } = play(['0S', '6H', '6D', '0C', 'KH'], ['hit'])
    expect(state.hands[0].status).toBe('bust')
    expect(state.dealer.cards).toHaveLength(2) // dealer 16 would have drawn otherwise
    expect(outcomes(state)).toEqual(['bust'])
    expect(state.result!.net).toBe(-1)
  })

  it('dealer busts: standing hands win', () => {
    const { state } = play(['0S', '6H', '2D', '0C', 'KH'], ['stand'])
    expect(state.dealer.isBust).toBe(true)
    expect(outcomes(state)).toEqual(['win'])
  })

  it('equal totals push; dealer higher wins', () => {
    expect(outcomes(play(['0S', '0H', '8D', '8C'], ['stand']).state)).toEqual(['push'])
    expect(outcomes(play(['0S', '0H', '7D', '8C'], ['stand']).state)).toEqual(['loss'])
  })
})

describe('dealer soft 17', () => {
  it('S17: dealer stands on A,6', () => {
    const { state } = play(['0S', 'AH', '8D', '6C', '4D'], ['stand'], rules({ dealerHitsSoft17: false }))
    expect(codesOf(state.dealer.cards)).toEqual(['AH', '6C'])
    expect(outcomes(state)).toEqual(['win']) // 18 vs 17
  })
  it('H17: dealer hits A,6 (and A,2,4)', () => {
    const h17 = rules({ dealerHitsSoft17: true })
    const a = play(['0S', 'AH', '8D', '6C', '4D'], ['stand'], h17).state
    expect(codesOf(a.dealer.cards)).toEqual(['AH', '6C', '4D'])
    expect(outcomes(a)).toEqual(['loss']) // 18 vs 21
    const b = play(['0S', 'AH', '8D', '2C', '4D', '3S'], ['stand'], h17).state
    expect(codesOf(b.dealer.cards)).toEqual(['AH', '2C', '4D', '3S']) // soft 17 -> hits to 20
  })
})

describe('double', () => {
  it('doubles the stake, deals exactly one card, then the hand ends', () => {
    const { state } = play(['5S', '6H', '6D', '0C', '2H', '0H'], ['double'])
    // player 11 + 2 = 13 (no further action); dealer 16 draws 10 and busts
    expect(state.hands[0]).toMatchObject({ cards: expect.any(Array), bet: 2, doubled: true, status: 'doubled', total: 13 })
    expect(state.hands[0].cards).toHaveLength(3)
    expect(state.result).toMatchObject({ net: 2, wagered: 2 })
  })

  it('a doubled bust loses twice the bet', () => {
    const { state } = play(['0S', '6H', '2D', '0C', 'KH'], ['double'])
    expect(state.hands[0]).toMatchObject({ status: 'bust', doubled: true })
    expect(state.result!.net).toBe(-2)
  })

  it('is only offered on two cards and as doubleOn allows', () => {
    expect(play(['5S', '6H', '6D', '0C', '2H'], ['hit']).state.legalActions).not.toContain('double')
    expect(play(['0S', '6H', '2D', '0C'], [], rules({ doubleOn: '9-11' })).state.legalActions).not.toContain('double')
    expect(play(['AS', '6H', '7D', '0C'], [], rules({ doubleOn: '10-11' })).state.legalActions).not.toContain('double')
    expect(play(['5S', '6H', '5D', '0C'], [], rules({ doubleOn: '10-11' })).state.legalActions).toContain('double')
  })
})

describe('split', () => {
  it('split aces get exactly one card each; A+10 after a split is 21 paid 1:1, not blackjack', () => {
    // P A, D 6, P A, D 10 | one card to each ace | dealer 16 draws 10 and busts
    const { state } = play(['AS', '6H', 'AD', '0C', '0S', 'KD', '0H'], ['split'])
    expect(state.phase).toBe('settled')
    expect(state.hands.map((h) => h.cards.length)).toEqual([2, 2])
    expect(state.hands.every((h) => h.total === 21 && !h.isBlackjack && h.splitAces)).toBe(true)
    expect(outcomes(state)).toEqual(['win', 'win'])
    expect(state.result).toMatchObject({ net: 2, wagered: 2 })
  })

  it('split aces vs dealer 20: 21s win 1:1 each (never 3:2)', () => {
    const { state } = play(['AS', 'KH', 'AD', '0C', 'QS', 'JD'], ['split'], rules(), 10)
    expect(state.result!.net).toBe(20)
    expect(outcomes(state)).toEqual(['win', 'win'])
  })

  it('split aces cannot be hit or doubled; A+A after a split is soft 12 and stands', () => {
    const { state } = play(['AS', '9H', 'AD', '8C', 'AC', '5D'], ['split'])
    // first ace gets another ace (no resplit by default): soft 12, stands; second gets 5: soft 16, stands
    expect(state.phase).toBe('settled')
    expect(state.hands.map((h) => [h.total, h.soft])).toEqual([[12, true], [16, true]])
    expect(outcomes(state)).toEqual(['loss', 'loss'])
  })

  it('21 after splitting tens is not blackjack and pushes a dealer multi-card 21', () => {
    // P 10, D 5, P 10, D 6 | split | hand 1 gets A (21, auto-stand) | hand 2 gets 9, stands | dealer 11 draws 10 = 21
    const { state } = play(['0S', '5H', 'KD', '6C', 'AS', '9D', '0H'], ['split', 'stand'])
    expect(state.hands[0]).toMatchObject({ total: 21, isBlackjack: false, status: 'stood', fromSplit: true })
    expect(outcomes(state)).toEqual(['push', 'loss'])
    expect(state.result!.net).toBe(-1)
  })

  it('allows splitting K,Q as a pair of 10s', () => {
    expect(play(['KS', '5H', 'QD', '6C']).state.legalActions).toContain('split')
  })

  it('deals the second card of each split hand only when that hand is reached (left to right)', () => {
    const { state } = play(['8S', '6H', '8D', '0C', '3S'], ['split'])
    expect(codesOf(state.hands[0].cards)).toEqual(['8S', '3S'])
    expect(codesOf(state.hands[1].cards)).toEqual(['8D'])
    expect(state.hands[1].status).toBe('waiting')
    expect(state.activeHand).toBe(0)
  })

  it('double after split follows DAS', () => {
    expect(play(['8S', '6H', '8D', '0C', '3S'], ['split']).state.legalActions).toContain('double')
    expect(play(['8S', '6H', '8D', '0C', '3S'], ['split'], rules({ doubleAfterSplit: false })).state.legalActions).not.toContain('double')
  })

  it('caps at maxSplitHands (4): a fourth-hand pair is played as a total', () => {
    // 8,8 split; first hand draws 8 -> resplit; again -> 4 hands; next 8 makes a pair that cannot split
    const { state } = play(['8S', '6H', '8D', '0C', '8C', '8H', '8S', '8D'], ['split', 'split', 'split'])
    expect(state.hands).toHaveLength(4)
    expect(state.hands[0].cards.map((c) => c.code[0])).toEqual(['8', '8'])
    expect(state.legalActions).not.toContain('split')
    expect(state.legalActions).toContain('hit')
    const two = play(['8S', '6H', '8D', '0C', '8C'], ['split'], rules({ maxSplitHands: 2 })).state
    expect(two.legalActions).not.toContain('split')
  })

  it('a resplit hand goes immediately to the right of the hand being split', () => {
    const { state } = play(['8S', '6H', '8D', '0C', '8C', '2S'], ['split', 'split'])
    expect(state.hands.map((h) => codesOf(h.cards))).toEqual([['8S', '2S'], ['8C'], ['8D']])
  })

  it('wagered counts splits and doubles', () => {
    // split 8s; hand 1: 8+3 = 11 double gets 10 -> 21; hand 2: 8+9 = 17 stand; dealer 16 draws 2 = 18
    const { state } = play(['8S', '6H', '8D', '0C', '3S', '0D', '9C', '2H'], ['split', 'double', 'stand'])
    expect(state.result!.wagered).toBe(3)
    expect(state.hands.map((h) => h.bet)).toEqual([2, 1])
    expect(outcomes(state)).toEqual(['win', 'loss'])
    expect(state.result!.net).toBe(1)
  })
})

describe('late surrender', () => {
  const late = rules({ surrender: 'late' })
  it('returns half the bet and the dealer does not draw', () => {
    const { state } = play(['0S', '0H', '6D', '6C'], ['surrender'], late, 10)
    expect(outcomes(state)).toEqual(['surrender'])
    expect(state.result!.net).toBe(-5)
    expect(state.dealer.cards).toHaveLength(2)
  })
  it('is not offered after a hit, after a split, without the rule, or vs dealer blackjack', () => {
    expect(play(['0S', '9H', '6D', '6C'], [], late).state.legalActions).toContain('surrender')
    expect(play(['0S', '9H', '6D', '6C'], []).state.legalActions).not.toContain('surrender')
    expect(play(['2S', '9H', '3D', '6C', '2H'], ['hit'], late).state.legalActions).not.toContain('surrender')
    expect(play(['8S', '9H', '8D', '6C', '2H'], ['split'], late).state.legalActions).not.toContain('surrender')
    const bj = play(['0S', 'AH', '6D', 'KC'], [], late).state
    expect(bj.phase).toBe('settled')
    expect(outcomes(bj)).toEqual(['loss'])
  })
  it('is offered on the first two cards after the peek finds no natural (A or 10 up)', () => {
    expect(play(['0S', 'AH', '6D', '7C'], [], late).state.legalActions).toEqual(['hit', 'stand', 'double', 'surrender'])
    expect(play(['0S', 'KH', '6D', '7C'], [], late).state.legalActions).toContain('surrender')
    const { state } = play(['0S', 'AH', '6D', '7C'], ['surrender'], late, 4)
    expect(state.result).toMatchObject({ net: -2, wagered: 4 })
  })
  it('a dealer natural behind a ten ends the round before surrender: full bet lost', () => {
    const { state } = play(['0S', 'KH', '6D', 'AC'], [], late, 10)
    expect(state.phase).toBe('settled')
    expect(state.result).toMatchObject({ net: -10, dealerBlackjack: true })
  })
  it('is offered alongside split on an unsplit pair, and on neither split hand', () => {
    const s = play(['8S', '0H', '8D', '7C'], [], late).state
    expect(s.legalActions).toEqual(['hit', 'stand', 'double', 'split', 'surrender'])
    const a = play(['8S', '0H', '8D', '7C', '3H'], ['split'], late).state
    expect(a.activeHand).toBe(0)
    expect(a.legalActions).not.toContain('surrender')
    const b = play(['8S', '0H', '8D', '7C', '3H', '2C'], ['split', 'stand'], late).state
    expect(b.activeHand).toBe(1)
    expect(b.hands[1].cards).toHaveLength(2)
    expect(b.legalActions).not.toContain('surrender')
  })
  it('is never offered vs a natural even without a peek: a surrendered hand then loses the full bet', () => {
    // dealerPeeks: false is out of scope (rules-spec 10), but the engine must not refund half vs a natural.
    const { state } = play(['0S', 'AH', '6D', 'KC'], ['surrender'], rules({ surrender: 'late', dealerPeeks: false }), 10)
    expect(state.result!.dealerBlackjack).toBe(true)
    expect(outcomes(state)).toEqual(['loss'])
    expect(state.result!.net).toBe(-10)
  })
})

describe('result and helpers', () => {
  it('cardsSeen includes every player card and the hole card', () => {
    const { state } = play(['0S', '6H', '2D', '0C', '5H', 'KH'], ['hit', 'stand'])
    expect(codesOf(state.result!.cardsSeen).sort()).toEqual(['0C', '0S', '2D', '5H', '6H', 'KH'].sort())
  })

  it('decisionContext is null unless a decision is pending, and mirrors legal actions', () => {
    expect(decisionContext(createRound(rules()))).toBeNull()
    const { state } = play(['8S', '6H', '8D', '0C'])
    expect(isDecisionPending(state)).toBe(true)
    const ctx = decisionContext(state)!
    expect(ctx.hand).toMatchObject({ total: 16, soft: false, pairRank: '8', canDouble: true, canSplit: true, canSurrender: false })
    expect(ctx.dealerUp.code).toBe('6H')
    expect(ctx).toMatchObject({ handIndex: 0, handCount: 1, bankroll: null })
  })

  it('affordableActions removes doubles and splits the bankroll cannot cover', () => {
    const { state } = play(['8S', '6H', '8D', '0C'], [], rules(), 10)
    expect(affordableActions(state, null)).toEqual(['hit', 'stand', 'double', 'split'])
    expect(affordableActions(state, 20)).toEqual(['hit', 'stand', 'double', 'split'])
    expect(affordableActions(state, 19)).toEqual(['hit', 'stand'])
    expect(decisionContext(state, undefined, 15)!.hand).toMatchObject({ canDouble: false, canSplit: false })
  })

  it('settled hand values are consistent with handValue', () => {
    const { state } = play(['AS', '6H', '7D', '0C', '9H', '5D'], ['hit', 'stand'])
    for (const h of state.hands) expect({ total: h.total, soft: h.soft }).toEqual(handValue(h.cards))
  })
})
