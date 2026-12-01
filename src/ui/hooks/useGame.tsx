import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { affordableActions, createRound, HiLoCounter, isDecisionPending, step, visibleCards, wageredSoFar } from '@/engine'
import { createShoe } from '@/shoe'
import { actionLabel, coachAdvice, type CoachAdvice } from '@/strategies'
import {
  DEFAULT_PRESET_ID, DEFAULT_RULES, DEFAULT_SEED, PLAY_DEFAULT_PRESET_ID, PLAY_DEFAULT_RULES, PLAY_LIMITS, PLAY_STARTING_BANKROLL, RULES_PRESETS,
  type Action, type CountSnapshot, type PlayUrlParams, type RoundState, type RulesConfig, type ShoeKind, type ShoeNotice, type ShoeProvider,
} from '@/types'
import { duration, stagger } from '@/ui/motion'
import { cardName, listCards, totalLabel } from '@/ui/lib/cards'
import { fmtInt } from '@/ui/lib/format'
import { useAnnouncer } from './useAnnouncer'
import { usePrefs } from './usePrefs'
import { useReducedMotion } from './useReducedMotion'
import { useToasts } from './useToasts'

/**
 * Play session (app level, so a hand in progress survives a trip to the Lab).
 * The engine (Dex) decides everything; this hook only feeds it cards, keeps the session bankroll,
 * the Hi-Lo counter and the coach tally, paces the dealer and narrates for screen readers.
 */

/** Parse `?shoe=local&seed=<n>` (testability contract). */
export function parsePlayUrl(search: string): PlayUrlParams {
  const q = new URLSearchParams(search)
  const shoe: ShoeKind = q.get('shoe') === 'local' ? 'local' : 'api'
  const raw = q.get('seed')
  const n = raw != null && /^-?\d+$/.test(raw) ? Number(raw) : null
  return { shoe, seed: shoe === 'local' ? (n ?? DEFAULT_SEED) : n }
}

export interface CoachHintState {
  id: number
  kind: 'flag' | 'best'
  action: Action
  text: string
  reason: string
}

export interface GameValue {
  round: RoundState
  /** Increments on every deal; used to key card slots so a new round re-animates. */
  roundNo: number
  bankroll: number
  /** Bankroll shown in the UI: minus this round's stakes until settle. */
  bankrollDisplay: number
  lastDelta: number | null
  bet: number
  betMessage: string | null
  canDeal: boolean
  dealReason: string | null
  bankrollEmpty: boolean
  /** Engine legal actions filtered by bankroll (Dex's affordableActions). */
  actions: Action[]
  /** True while cards are travelling or cards are being fetched: actions are locked. */
  busy: boolean
  dealingSlow: boolean
  clearing: boolean
  dealerSkipping: boolean
  /** Hole card is flipping: dealer total and result banner wait. */
  revealing: boolean
  shoeKind: ShoeKind
  /** What the URL asked for (`?shoe=local` = seeded test shoe, never shown as "Offline"). */
  requestedShoe: ShoeKind
  shoeReady: boolean
  remaining: number
  shoeSize: number
  cutAt: number
  count: CountSnapshot
  coachBest: CoachAdvice | null
  hint: CoachHintState | null
  tally: { matched: number; total: number }
  addChip: (value: number) => void
  clearBet: () => void
  deal: () => void
  act: (action: Action) => void
  skipDealer: () => void
  dismissHint: () => void
  resetBankroll: () => void
}

const GameContext = createContext<GameValue | null>(null)
const wait = (ms: number) => new Promise<void>((r) => window.setTimeout(r, ms))

function resultSentence(state: RoundState, bankrollAfter: number): string {
  const res = state.result
  if (!res) return ''
  const parts: string[] = []
  const d = state.dealer
  if (!d.holeCardHidden && state.hands.some((h) => !h.isBust && h.status !== 'surrendered')) {
    parts.push(d.isBust ? `Dealer busts with ${d.visible.total}.` : `Dealer has ${listCards(d.cards)}, ${d.isBlackjack ? 'blackjack' : d.visible.total}.`)
  }
  const one = (i: number) => {
    const h = state.hands[i]
    const net = h.net ?? 0
    switch (h.outcome) {
      case 'blackjack': return `Blackjack! You win ${fmtInt(net)}.`
      case 'win': return `You win ${fmtInt(net)}.`
      case 'push': return `Push. Your ${fmtInt(h.bet)} is returned.`
      case 'bust': return `You bust with ${h.total}. You lose ${fmtInt(-net)}.`
      case 'surrender': return `Surrendered: half your bet returned. You lose ${fmtInt(-net)}.`
      default: return `Dealer wins. You lose ${fmtInt(-net)}.`
    }
  }
  if (state.hands.length === 1) parts.push(one(0))
  else {
    state.hands.forEach((_, i) => parts.push(`Hand ${i + 1}: ${one(i)}`))
    parts.push(`Net ${res.net >= 0 ? '+' : '−'}${fmtInt(Math.abs(res.net))}.`)
  }
  parts.push(`Bankroll ${fmtInt(bankrollAfter)}.`)
  return parts.join(' ')
}

function dealSentence(state: RoundState): string {
  const h = state.hands[0]
  const up = state.dealer.cards[0]
  if (!h || !up) return ''
  const total = h.isBlackjack ? 'blackjack' : totalLabel(h).toLowerCase()
  return `You have ${listCards(h.cards)}, ${total}. Dealer shows ${cardName(up)}.`
}

export function GameProvider({ children, search }: { children: ReactNode; search?: string }) {
  const { prefs } = usePrefs()
  const { announce } = useAnnouncer()
  const { toast } = useToasts()
  const reduced = useReducedMotion()
  // Play rules: the "Late surrender" switch (Dr. Lee 2026-12-01, default on) picks Dex's Play default
  // (PLAY_DEFAULT_RULES, late surrender) or the surrender-off default; other presets get surrender overridden.
  // Saved prefs without `lateSurrender` get the default (on), so existing players end up with surrender on.
  const rules = useMemo(() => {
    const id = prefs.rulesPresetId
    if (id === PLAY_DEFAULT_PRESET_ID || id === DEFAULT_PRESET_ID) return prefs.lateSurrender ? PLAY_DEFAULT_RULES : DEFAULT_RULES
    const base = (RULES_PRESETS.find((p) => p.id === id) ?? RULES_PRESETS[0]).rules
    const surrender: RulesConfig['surrender'] = prefs.lateSurrender ? 'late' : 'none'
    return base.surrender === surrender ? base : { ...base, surrender }
  }, [prefs.rulesPresetId, prefs.lateSurrender])
  const params = useMemo(() => parsePlayUrl(search ?? window.location.search), [search])

  const [round, setRoundState] = useState<RoundState>(() => createRound(rules))
  const roundRef = useRef(round)
  const [revealing, setRevealing] = useState(false)
  const revealTimer = useRef<number | undefined>(undefined)
  const setRound = (s: RoundState) => {
    const prev = roundRef.current
    if (prev.dealer.holeCardHidden && prev.dealer.cards.length >= 2 && !s.dealer.holeCardHidden && !skipRef.current) {
      // Hole-card flip (MV-02): dealer total and result wait for the flip to finish.
      setRevealing(true)
      window.clearTimeout(revealTimer.current)
      revealTimer.current = window.setTimeout(() => setRevealing(false), (reducedRef.current ? duration.fast : duration.flip) * 1000)
    }
    roundRef.current = s
    setRoundState(s)
  }
  const [bankroll, setBankroll] = useState(PLAY_STARTING_BANKROLL)
  const bankrollRef = useRef(bankroll)
  bankrollRef.current = bankroll
  const [lastDelta, setLastDelta] = useState<number | null>(null)
  const [bet, setBet] = useState(0)
  const [betMessage, setBetMessage] = useState<string | null>(null)
  const [fetching, setFetching] = useState(false)
  const [animating, setAnimating] = useState(false)
  const [dealingSlow, setDealingSlow] = useState(false)
  const [clearing, setClearing] = useState(false)
  const [dealerSkipping, setDealerSkipping] = useState(false)
  const [shoeKind, setShoeKind] = useState<ShoeKind>(params.shoe)
  const [shoeReady, setShoeReady] = useState(false)
  const [remaining, setRemaining] = useState(rules.decks * 52)
  const [countVersion, setCountVersion] = useState(0)
  const [roundNo, setRoundNo] = useState(0)
  const [hint, setHint] = useState<CoachHintState | null>(null)
  const [tally, setTally] = useState({ matched: 0, total: 0 })

  const shoeRef = useRef<ShoeProvider | null>(null)
  const counterRef = useRef(new HiLoCounter())
  const skipRef = useRef(false)
  const animTimer = useRef<number | undefined>(undefined)
  const hintSeq = useRef(0)
  const reducedRef = useRef(reduced)
  reducedRef.current = reduced

  const resetCount = useCallback(() => {
    counterRef.current.reset()
    setCountVersion((v) => v + 1)
  }, [])

  const onNotice = useCallback(
    (n: ShoeNotice) => {
      if (n.type === 'fallback-local') {
        setShoeKind('local')
        resetCount()
        toast({
          id: 'fallback',
          tone: 'warning',
          title: "The card service isn't responding.",
          body: 'We switched to the built-in shuffler, so your game continues.',
        })
      } else if (n.type === 'new-shoe' && n.reason === 'expired') {
        resetCount()
        toast({ id: `expired-${Date.now()}`, title: 'New shoe shuffled.' })
      } else if (n.type === 'retrying') {
        setDealingSlow(true)
      }
    },
    [resetCount, toast],
  )

  // Create the shoe once (StrictMode-safe).
  useEffect(() => {
    if (shoeRef.current) return
    const shoe = createShoe({ kind: params.shoe, rules, seed: params.seed, onNotice })
    shoeRef.current = shoe
    shoe
      .newShoe(rules.decks)
      .catch(() => undefined)
      .finally(() => {
        setShoeKind(shoe.kind)
        setRemaining(shoe.remaining())
        setShoeReady(true)
      })
  }, [])

  /** Lock actions while new cards travel in (MI-01): (n-1) * stagger.deal + duration.deal. */
  const lockForCards = useCallback((n: number, extraMs = 0) => {
    const ms = reducedRef.current ? duration.fast * 1000 : ((n - 1) * stagger.deal + duration.deal) * 1000 + extraMs
    window.clearTimeout(animTimer.current)
    setAnimating(true)
    animTimer.current = window.setTimeout(() => setAnimating(false), ms)
  }, [])

  const draw = useCallback(async (n: number) => {
    const shoe = shoeRef.current
    if (!shoe) throw new Error('Shoe not ready')
    const slow = window.setTimeout(() => setDealingSlow(true), 1000)
    try {
      return await shoe.draw(n)
    } finally {
      window.clearTimeout(slow)
      setDealingSlow(false)
      setShoeKind(shoe.kind)
    }
  }, [])

  const settle = useCallback(
    async (s: RoundState) => {
      const res = s.result
      if (!res) return
      const after = bankrollRef.current + res.net
      setBankroll(after)
      setLastDelta(res.net)
      announce(resultSentence(s, after))
      counterRef.current.seeAll(res.cardsSeen)
      setCountVersion((v) => v + 1)
      const shoe = shoeRef.current
      if (shoe?.needsReshuffle()) {
        try {
          await shoe.reshuffle()
        } catch {
          /* ApiShoe falls back internally */
        }
        resetCount()
        setRemaining(shoe.remaining())
        toast({ id: `reshuffle-${Date.now()}`, title: 'Cut card reached. New shoe shuffled.' })
      }
    },
    [announce, resetCount, toast],
  )

  /** Feed the engine until it needs no more cards (the caller loop from interfaces.md). */
  const advance = useCallback(
    async (start: RoundState) => {
      let s = start
      setFetching(true)
      try {
        let first = true
        while (s.cardsNeeded > 0) {
          if (s.phase === 'dealerTurn' && !skipRef.current) {
            // Pace the dealer: hole flip first, then a pause between draws (MI-02).
            const pause = reducedRef.current ? duration.fast : first ? duration.flip : duration.base + duration.deal
            first = false
            await wait(pause * 1000)
          }
          const n = s.cardsNeeded
          const cards = await draw(n)
          s = step(s, { type: 'cards', cards })
          setRound(s)
          setRemaining(shoeRef.current?.remaining() ?? 0)
          if (!skipRef.current) lockForCards(n)
        }
      } catch {
        toast({ id: 'draw-failed', tone: 'warning', title: "Cards couldn't be dealt.", body: 'Please try again.' })
      } finally {
        setFetching(false)
      }
      return s
    },
    [draw, lockForCards, toast],
  )

  const finishIfSettled = useCallback(
    async (s: RoundState) => {
      if (s.phase === 'settled') {
        if (skipRef.current) {
          setAnimating(false)
          setRevealing(false)
        }
        skipRef.current = false
        setDealerSkipping(false)
        await settle(s)
      }
    },
    [settle],
  )

  const addChip = useCallback(
    (value: number) => {
      const phase = roundRef.current.phase
      if (phase !== 'betting' && phase !== 'settled') return
      setBet((b) => {
        const next = b + value
        if (next > PLAY_LIMITS.max) {
          setBetMessage(`Table max is ${fmtInt(PLAY_LIMITS.max)}`)
          return b
        }
        if (next > bankrollRef.current) {
          setBetMessage("Bet can't exceed your bankroll")
          return b
        }
        setBetMessage(null)
        announce(`Bet ${fmtInt(next)}.`)
        return next
      })
    },
    [announce],
  )

  const clearBet = useCallback(() => {
    setBet(0)
    setBetMessage(null)
    announce('Bet cleared.')
  }, [announce])

  const bankrollEmpty = bankroll < PLAY_LIMITS.min
  const dealReason =
    !shoeReady ? 'Shuffling the shoe…'
    : bankrollEmpty ? "You're out of chips."
    : bet < PLAY_LIMITS.min ? `Minimum bet is ${fmtInt(PLAY_LIMITS.min)}.`
    : bet > bankroll ? "Bet can't exceed your bankroll."
    : null
  const canDeal = (round.phase === 'betting' || round.phase === 'settled') && !fetching && !clearing && dealReason === null

  const deal = useCallback(async () => {
    const cur = roundRef.current
    if (!(cur.phase === 'betting' || cur.phase === 'settled') || fetching || clearing || dealReason !== null) return
    setHint(null)
    setLastDelta(null)
    let s = cur
    if (s.phase === 'settled') {
      // MV-12 table clear, never longer than duration.base.
      setClearing(true)
      await wait((reducedRef.current ? duration.fast : duration.base) * 1000)
      setClearing(false)
      s = step(s, { type: 'next' })
    }
    // Rule changes (e.g. the surrender switch) apply from the next hand only, never mid-hand.
    if (s.rules !== rules) s = createRound(rules)
    s = step(s, { type: 'bet', amount: bet })
    setRoundNo((n) => n + 1)
    setRound(s)
    lockForCards(4)
    s = await advance(s)
    lockForCards(4)
    if (s.phase === 'playerTurn' || s.phase === 'settled') announce(dealSentence(s))
    await finishIfSettled(s)
  }, [advance, announce, bet, clearing, dealReason, fetching, finishIfSettled, lockForCards, rules])

  const busy = fetching || animating || clearing || revealing
  const actions = useMemo(
    () => (isDecisionPending(round) ? affordableActions(round, bankroll) : []),
    [round, bankroll],
  )

  const coachBest = useMemo(() => {
    if (prefs.coach === 'off' || !isDecisionPending(round)) return null
    try {
      return coachAdvice(round, bankroll)
    } catch {
      return null
    }
  }, [prefs.coach, round, bankroll])

  // "Show best move": announce the suggestion at each new decision.
  const lastSuggest = useRef('')
  useEffect(() => {
    if (prefs.coach !== 'before' || !coachBest || busy) return
    const key = `${round.activeHand}-${round.hands[round.activeHand]?.cards.length}-${round.hands.length}`
    if (lastSuggest.current === key) return
    lastSuggest.current = key
    announce(`Coach suggests ${actionLabel(coachBest.action)}.`)
  }, [prefs.coach, coachBest, busy, round, announce])

  const act = useCallback(
    async (action: Action) => {
      const cur = roundRef.current
      if (busy || !isDecisionPending(cur) || !affordableActions(cur, bankrollRef.current).includes(action)) return
      // Coach: evaluate before the move, never block it (D7).
      if (prefs.coach !== 'off') {
        let advice: CoachAdvice | null = null
        try {
          advice = coachAdvice(cur, bankrollRef.current)
        } catch {
          advice = null
        }
        if (advice) {
          const ok = advice.action === action
          setTally((t) => ({ matched: t.matched + (ok ? 1 : 0), total: t.total + 1 }))
          if (!ok) {
            const best = actionLabel(advice.action)
            const up = advice.upcard === 'A' ? 'an ace' : advice.upcard
            setHint({
              id: ++hintSeq.current,
              kind: 'flag',
              action: advice.action,
              text: `Coach: ${best} was the best move.`,
              reason: `${advice.handLabel} vs dealer ${up}: basic strategy says ${best}.`,
            })
            announce(`Coach: best move was ${best}.`)
          } else setHint(null)
        }
      }
      const h = cur.hands[cur.activeHand]
      const before = h.cards.length
      let s = step(cur, { type: 'action', action })
      setRound(s)
      s = await advance(s)
      // Narrate the drawn card for hit/double.
      const hAfter = s.hands[cur.activeHand]
      if ((action === 'hit' || action === 'double') && hAfter && hAfter.cards.length > before && s.phase !== 'settled') {
        const c = hAfter.cards[hAfter.cards.length - 1]
        announce(`You drew ${cardName(c)}. ${hAfter.isBust ? `Bust, ${hAfter.total}` : totalLabel(hAfter)}.`)
      } else if (action === 'split' && s.phase === 'playerTurn') {
        announce(`Split into ${s.hands.length} hands. Playing hand ${s.activeHand + 1} of ${s.hands.length}.`)
      }
      await finishIfSettled(s)
    },
    [advance, announce, busy, finishIfSettled, prefs.coach],
  )

  const skipDealer = useCallback(() => {
    if (roundRef.current.phase !== 'dealerTurn') return
    skipRef.current = true
    setDealerSkipping(true)
  }, [])

  const dismissHint = useCallback(() => setHint(null), [])

  const resetBankroll = useCallback(() => {
    const phase = roundRef.current.phase
    if (phase !== 'betting' && phase !== 'settled') return
    setBankroll(PLAY_STARTING_BANKROLL)
    setLastDelta(null)
    setBet((b) => Math.min(b, PLAY_STARTING_BANKROLL))
    announce(`Bankroll reset to ${fmtInt(PLAY_STARTING_BANKROLL)}.`)
  }, [announce])

  useEffect(() => () => {
    window.clearTimeout(animTimer.current)
    window.clearTimeout(revealTimer.current)
  }, [])

  const count = useMemo(() => {
    void countVersion
    const c = counterRef.current
    return round.phase === 'settled' || round.phase === 'betting' ? c.snapshot(remaining) : c.snapshotWith(visibleCards(round), remaining)
  }, [round, remaining, countVersion])

  const staked = round.phase === 'betting' || round.phase === 'settled' ? 0 : Math.max(wageredSoFar(round), round.baseBet)
  const shoeSize = rules.decks * 52

  const value: GameValue = {
    round, roundNo, bankroll, bankrollDisplay: bankroll - staked, lastDelta, bet, betMessage, canDeal, dealReason, bankrollEmpty,
    actions, busy, dealingSlow, clearing, dealerSkipping, revealing, shoeKind, requestedShoe: params.shoe, shoeReady, remaining, shoeSize,
    cutAt: shoeSize * (1 - rules.penetration), count, coachBest, hint, tally,
    addChip, clearBet, deal: () => void deal(), act: (a) => void act(a), skipDealer, dismissHint, resetBankroll,
  }
  return <GameContext.Provider value={value}>{children}</GameContext.Provider>
}

export function useGame(): GameValue {
  const ctx = useContext(GameContext)
  if (!ctx) throw new Error('useGame must be used inside <GameProvider>')
  return ctx
}
