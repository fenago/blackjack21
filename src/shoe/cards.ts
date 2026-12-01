/**
 * Card factory in the exact Deck of Cards API shape (see docs/deck-of-cards-api.md).
 * Cards are cached and frozen: one shared object per code, so shoes never allocate per deal.
 */
import type { Card, CardValue, Suit } from '@/types'

const IMG = 'https://deckofcardsapi.com/static/img/'

/** Rank characters in API order: A, 2-9, 0 (ten), J, Q, K. */
export const RANK_CHARS = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '0', 'J', 'Q', 'K'] as const
/** Suit characters in the API's unshuffled order: Spades, Diamonds, Clubs, Hearts. */
export const SUIT_CHARS = ['S', 'D', 'C', 'H'] as const

const VALUE: Record<string, CardValue> = {
  A: 'ACE', '2': '2', '3': '3', '4': '4', '5': '5', '6': '6', '7': '7', '8': '8', '9': '9',
  '0': '10', J: 'JACK', Q: 'QUEEN', K: 'KING',
}
const SUIT: Record<string, Suit> = { S: 'SPADES', D: 'DIAMONDS', C: 'CLUBS', H: 'HEARTS' }

const cache = new Map<string, Card>()

/**
 * Build (or fetch from cache) the API-shaped card for a code like 'AS', '0H', 'KD'.
 * The Ace of Diamonds image is `aceDiamonds.png`, as served by the API.
 * Throws on an invalid code (programming error, never user input).
 */
export function card(code: string): Card {
  const key = code.toUpperCase()
  const hit = cache.get(key)
  if (hit) return hit
  const value = VALUE[key[0]]
  const suit = SUIT[key[1]]
  if (key.length !== 2 || !value || !suit) throw new Error(`Invalid card code: ${code}`)
  const file = key === 'AD' ? 'aceDiamonds' : key
  const c: Card = Object.freeze({
    code: key,
    value,
    suit,
    image: `${IMG}${file}.png`,
    images: Object.freeze({ svg: `${IMG}${file}.svg`, png: `${IMG}${file}.png` }),
  }) as Card
  cache.set(key, c)
  return c
}

/** Convenience for tests and rigged shoes: cards('AS', '0H') or cards(['AS', '0H']). */
export function cards(...codes: (string | string[])[]): Card[] {
  return codes.flat().map(card)
}

/** One 52-card deck in the API's unshuffled order (A-K of Spades, Diamonds, Clubs, Hearts). */
export function deckCodes(): string[] {
  const out: string[] = []
  for (const s of SUIT_CHARS) for (const r of RANK_CHARS) out.push(r + s)
  return out
}

/** `decks` full decks of shared Card objects, unshuffled. */
export function shoeCards(decks: number): Card[] {
  const one = deckCodes().map(card)
  const out: Card[] = []
  for (let d = 0; d < decks; d++) out.push(...one)
  return out
}
