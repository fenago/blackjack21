/**
 * The round state machine: a pure reducer `step(state, event) -> state`.
 * It never draws: it sets `cardsNeeded` and the caller feeds cards with a `cards` event.
 * Semantics: docs/strategy/rules-spec.md sections 4, 5 and 7. Contract: src/types (RoundState).
 *
 * Phases: betting -> dealing -> (peek, internal) -> playerTurn -> dealerTurn -> settled.
 * Illegal events return the same state object unchanged (never throws).
 */
import type {
  Action, Card, CountSnapshot, DealerState, HandOutcome, HandState, HandView, RoundContext,
  RoundEvent, RoundResult, RoundState, RulesConfig,
} from '@/types'
import { NO_COUNT } from '@/types'
import { handValue, pairRank, rankOf } from './hand'
import { canDoubleValue, dealerShouldHit, naturalPayout } from './rules'

const NO_VALUE = Object.freeze({ total: 0, soft: false })
const EMPTY_DEALER: DealerState = Object.freeze({
  cards: [], holeCardHidden: true, visible: NO_VALUE, isBlackjack: false, isBust: false,
}) as DealerState
const NONE: Action[] = []

/** A fresh round waiting for a bet. */
export function createRound(rules: RulesConfig): RoundState {
  return {
    phase: 'betting', rules, baseBet: 0, hands: [], activeHand: 0, dealer: EMPTY_DEALER,
    legalActions: NONE, cardsNeeded: 0, result: null,
  }
}

/** Advance the round by one event. Pure; returns `state` itself when the event is illegal. */
export function step(state: RoundState, event: RoundEvent): RoundState {
  switch (event.type) {
    case 'bet':
      if (state.phase !== 'betting' || !(event.amount > 0) || !Number.isFinite(event.amount)) return state
      return { ...state, phase: 'dealing', baseBet: event.amount, cardsNeeded: 4 }
    case 'cards': {
      const cs = event.cards
      if (state.cardsNeeded === 0 || !cs || cs.length !== state.cardsNeeded) return state
      if (state.phase === 'dealing') return onDeal(state, cs)
      if (state.phase === 'playerTurn') return onPlayerCard(state, cs[0])
      if (state.phase === 'dealerTurn') return onDealerCard(state, cs[0])
      return state
    }
    case 'action':
      if (state.phase !== 'playerTurn' || state.cardsNeeded > 0 || !state.legalActions.includes(event.action)) return state
      return onAction(state, event.action)
    case 'next':
      return state.phase === 'settled' ? createRound(state.rules) : state
    default:
      return state
  }
}

/* ------------------------------------------------------------------ */
/* Hands                                                               */
/* ------------------------------------------------------------------ */

function makeHand(cards: Card[], bet: number, base: Partial<HandState> = {}): HandState {
  const fromSplit = base.fromSplit ?? false
  const v = handValue(cards)
  const isBlackjack = !fromSplit && cards.length === 2 && v.total === 21
  return {
    total: v.total, soft: v.soft, cards, bet,
    status: base.status ?? 'active',
    isBlackjack,
    isBust: v.total > 21,
    doubled: base.doubled ?? false,
    fromSplit,
    splitAces: base.splitAces ?? false,
    outcome: null,
    net: null,
  }
}

function withCards(h: HandState, cards: Card[], patch: Partial<HandState> = {}): HandState {
  const v = handValue(cards)
  return { ...h, ...patch, cards, total: v.total, soft: v.soft, isBust: v.total > 21 }
}

/** Rules-only legal actions for a hand that is waiting for a decision. */
export function handLegalActions(h: HandState, handCount: number, r: RulesConfig): Action[] {
  if (h.total >= 21 || h.cards.length < 2) return NONE
  const out: Action[] = []
  const acesLocked = h.splitAces && !r.hitSplitAces
  if (!acesLocked) out.push('hit')
  out.push('stand')
  if (h.cards.length === 2 && !acesLocked && (!h.fromSplit || r.doubleAfterSplit) && canDoubleValue(h, r)) out.push('double')
  const pr = pairRank(h.cards)
  if (pr !== null && handCount < r.maxSplitHands && !(pr === 'A' && h.splitAces && !r.resplitAces)) out.push('split')
  if (r.surrender === 'late' && h.cards.length === 2 && handCount === 1 && !h.fromSplit) out.push('surrender')
  return out
}

/* ------------------------------------------------------------------ */
/* Transitions                                                         */
/* ------------------------------------------------------------------ */

function onDeal(state: RoundState, cs: Card[]): RoundState {
  const [p1, up, p2, hole] = cs
  const hand = makeHand([p1, p2], state.baseBet)
  const dealerCards = [up, hole]
  const upRank = rankOf(up)
  const dealerBJ = handValue(dealerCards).total === 21
  const dealer: DealerState = {
    cards: dealerCards, holeCardHidden: true, visible: handValue([up]), isBlackjack: false, isBust: false,
  }
  const base: RoundState = { ...state, hands: [hand], activeHand: 0, dealer, cardsNeeded: 0 }
  // Peek: a dealer natural behind an A or ten ends the round before any player action.
  if (state.rules.dealerPeeks && (upRank === 'A' || upRank === '10') && dealerBJ) return settle(base)
  // Player natural: paid at once, dealer does not draw.
  if (hand.isBlackjack) return settle({ ...base, hands: [{ ...hand, status: 'blackjack' }] })
  return { ...base, phase: 'playerTurn', legalActions: handLegalActions(hand, 1, state.rules) }
}

function onAction(state: RoundState, action: Action): RoundState {
  const i = state.activeHand
  const h = state.hands[i]
  switch (action) {
    case 'hit':
      return { ...state, cardsNeeded: 1, legalActions: NONE }
    case 'stand':
      return advance(replaceHand(state, i, { ...h, status: 'stood' }), i)
    case 'double':
      return {
        ...replaceHand(state, i, { ...h, bet: h.bet * 2, doubled: true, status: 'doubled' }),
        cardsNeeded: 1, legalActions: NONE,
      }
    case 'split': {
      const aces = rankOf(h.cards[0]) === 'A'
      const left = makeHand([h.cards[0]], h.bet, { fromSplit: true, splitAces: aces, status: 'active' })
      const right = makeHand([h.cards[1]], state.baseBet, { fromSplit: true, splitAces: aces, status: 'waiting' })
      const hands = state.hands.slice()
      hands.splice(i, 1, left, right)
      return { ...state, hands, cardsNeeded: 1, legalActions: NONE }
    }
    case 'surrender':
      return advance(replaceHand(state, i, { ...h, status: 'surrendered' }), i)
  }
}

function onPlayerCard(state: RoundState, c: Card): RoundState {
  const i = state.activeHand
  const h = state.hands[i]
  const r = state.rules
  const next = withCards(h, [...h.cards, c])

  if (h.doubled) {
    // Double: exactly one card, then the hand ends.
    return advance(replaceHand(state, i, { ...next, status: next.isBust ? 'bust' : 'doubled' }), i)
  }
  if (next.isBust) return advance(replaceHand(state, i, { ...next, status: 'bust' }), i)
  if (next.total === 21) return advance(replaceHand(state, i, { ...next, status: 'stood' }), i)

  const s = replaceHand(state, i, { ...next, status: 'active' })
  const legal = handLegalActions(next, s.hands.length, r)
  // Split aces without hitSplitAces: one card each, then stand (unless resplitting is legal).
  if (next.splitAces && !r.hitSplitAces && !legal.includes('split')) {
    return advance(replaceHand(state, i, { ...next, status: 'stood' }), i)
  }
  return { ...s, cardsNeeded: 0, legalActions: legal }
}

/** Move to the next hand (which needs its second card) or to the dealer. */
function advance(state: RoundState, from: number): RoundState {
  const n = from + 1
  if (n < state.hands.length) {
    const hands = state.hands.slice()
    hands[n] = { ...hands[n], status: 'active' }
    return { ...state, hands, activeHand: n, cardsNeeded: 1, legalActions: NONE }
  }
  return startDealer(state)
}

function startDealer(state: RoundState): RoundState {
  const dealer = reveal(state.dealer.cards)
  const live = state.hands.some((h) => h.status !== 'bust' && h.status !== 'surrendered')
  const s: RoundState = { ...state, dealer, legalActions: NONE, cardsNeeded: 0 }
  if (live && dealerShouldHit(dealer.visible, state.rules)) return { ...s, phase: 'dealerTurn', cardsNeeded: 1 }
  return settle(s)
}

function onDealerCard(state: RoundState, c: Card): RoundState {
  const dealer = reveal([...state.dealer.cards, c])
  const s: RoundState = { ...state, dealer }
  if (dealerShouldHit(dealer.visible, state.rules)) return { ...s, cardsNeeded: 1 }
  return settle({ ...s, cardsNeeded: 0 })
}

function reveal(cards: Card[]): DealerState {
  const v = handValue(cards)
  return { cards, holeCardHidden: false, visible: v, isBlackjack: cards.length === 2 && v.total === 21, isBust: v.total > 21 }
}

function replaceHand(state: RoundState, i: number, h: HandState): RoundState {
  const hands = state.hands.slice()
  hands[i] = h
  return { ...state, hands }
}

/* ------------------------------------------------------------------ */
/* Settlement (rules-spec section 7)                                   */
/* ------------------------------------------------------------------ */

function settle(state: RoundState): RoundState {
  const r = state.rules
  const dealer = state.dealer.holeCardHidden ? reveal(state.dealer.cards) : state.dealer
  const d = dealer.visible.total
  let net = 0
  let wagered = 0
  const hands = state.hands.map((h): HandState => {
    let outcome: HandOutcome
    let hn: number
    // Late surrender never refunds half vs a natural. With the peek this is unreachable (the round
    // ends at the deal); it only guards dealerPeeks: false, which rules-spec 10 keeps out of scope.
    if (h.status === 'surrendered' && !dealer.isBlackjack) { outcome = 'surrender'; hn = -h.bet / 2 }
    else if (dealer.isBlackjack) {
      if (h.isBlackjack) { outcome = 'push'; hn = 0 } else { outcome = 'loss'; hn = -h.bet }
    } else if (h.isBlackjack) { outcome = 'blackjack'; hn = naturalPayout(h.bet, r) }
    else if (h.isBust) { outcome = 'bust'; hn = -h.bet }
    else if (dealer.isBust || h.total > d) { outcome = 'win'; hn = h.bet }
    else if (h.total === d) { outcome = 'push'; hn = 0 }
    else { outcome = 'loss'; hn = -h.bet }
    net += hn
    wagered += h.bet
    const status = h.status === 'active' || h.status === 'waiting' ? (h.isBlackjack ? 'blackjack' : 'stood') : h.status
    return { ...h, status, outcome, net: hn }
  })
  const cardsSeen: Card[] = []
  for (const h of hands) for (const c of h.cards) cardsSeen.push(c)
  for (const c of dealer.cards) cardsSeen.push(c)
  const result: RoundResult = {
    hands: hands.map((h) => ({ cards: h.cards, bet: h.bet, doubled: h.doubled, outcome: h.outcome as HandOutcome, net: h.net as number })),
    dealer: dealer.cards,
    dealerBlackjack: dealer.isBlackjack,
    wagered,
    net,
    cardsSeen,
  }
  return { ...state, phase: 'settled', hands, dealer, legalActions: NONE, cardsNeeded: 0, result }
}

/* ------------------------------------------------------------------ */
/* Read-only helpers for the UI, coach, counter and runner             */
/* ------------------------------------------------------------------ */

/** Units staked so far this round (initial bet + doubles + splits). */
export function wageredSoFar(state: RoundState): number {
  let w = 0
  for (const h of state.hands) w += h.bet
  return w
}

/**
 * Legal actions with the bankroll taken into account (rules-spec section 9): a double or split
 * whose extra stake the bankroll cannot cover is removed. `bankroll` = funds at the start of the
 * round (before this round's bet); null = unlimited (Lab). Use this for the Play action bar.
 */
export function affordableActions(state: RoundState, bankroll: number | null): Action[] {
  if (bankroll === null || state.legalActions.length === 0) return state.legalActions
  const free = bankroll - wageredSoFar(state)
  const h = state.hands[state.activeHand]
  return state.legalActions.filter((a) =>
    a === 'double' ? free >= h.bet : a === 'split' ? free >= state.baseBet : true)
}

/** True when the engine is waiting for a player decision. */
export const isDecisionPending = (state: RoundState): boolean =>
  state.phase === 'playerTurn' && state.cardsNeeded === 0 && state.legalActions.length > 0

/**
 * Decision context for strategies and the coach, or null when no decision is pending.
 * `count` should include the cards visible so far (see `visibleCards`).
 */
export function decisionContext(
  state: RoundState, count: CountSnapshot = NO_COUNT, bankroll: number | null = null,
): RoundContext | null {
  if (!isDecisionPending(state)) return null
  const h = state.hands[state.activeHand]
  const legal = affordableActions(state, bankroll)
  const hand: HandView = {
    total: h.total, soft: h.soft, cards: h.cards,
    pairRank: pairRank(h.cards),
    fromSplit: h.fromSplit,
    canDouble: legal.includes('double'),
    canSplit: legal.includes('split'),
    canSurrender: legal.includes('surrender'),
  }
  return {
    rules: state.rules, hand, dealerUp: state.dealer.cards[0], count, bankroll,
    handIndex: state.activeHand, handCount: state.hands.length,
  }
}

/** Cards a player can see right now: all player cards, the dealer upcard, and the hole card once revealed. */
export function visibleCards(state: RoundState): Card[] {
  const out: Card[] = []
  for (const h of state.hands) for (const c of h.cards) out.push(c)
  const d = state.dealer
  if (d.cards.length > 0) {
    if (d.holeCardHidden) out.push(d.cards[0])
    else for (const c of d.cards) out.push(c)
  }
  return out
}
