import type { Card, HandValue } from '@/types'

const RANK_WORDS: Record<Card['value'], string> = {
  ACE: 'ace', '2': '2', '3': '3', '4': '4', '5': '5', '6': '6', '7': '7', '8': '8', '9': '9', '10': '10',
  JACK: 'jack', QUEEN: 'queen', KING: 'king',
}
const RANK_SHORT: Record<Card['value'], string> = {
  ACE: 'A', '2': '2', '3': '3', '4': '4', '5': '5', '6': '6', '7': '7', '8': '8', '9': '9', '10': '10',
  JACK: 'J', QUEEN: 'Q', KING: 'K',
}
const SUIT_SYMBOL: Record<Card['suit'], string> = { SPADES: '♠', HEARTS: '♥', DIAMONDS: '♦', CLUBS: '♣' }

/** Spoken card name for live regions: "10 of hearts", "king of spades". Never codes or file names. */
export const cardName = (c: Card): string => `${RANK_WORDS[c.value]} of ${c.suit.toLowerCase()}`

/** Alt text: "King of spades". */
export const cardAlt = (c: Card): string => {
  const n = cardName(c)
  return n.charAt(0).toUpperCase() + n.slice(1)
}

export const cardRankShort = (c: Card): string => RANK_SHORT[c.value]
export const suitSymbol = (c: Card): string => SUIT_SYMBOL[c.suit]
export const isRedSuit = (c: Card): boolean => c.suit === 'HEARTS' || c.suit === 'DIAMONDS'

/** "Hard 16" / "Soft 17" (display). */
export const totalLabel = (v: HandValue): string => `${v.soft ? 'Soft' : 'Hard'} ${v.total}`

/** "10 of hearts and 6 of spades" */
export function listCards(cards: readonly Card[]): string {
  const names = cards.map(cardName)
  if (names.length <= 1) return names.join('')
  return `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}`
}

/** Dealer upcard as a total-pill word: "Shows 9", "Shows A". */
export const showsLabel = (up: Card): string => `Shows ${RANK_SHORT[up.value] === '10' || ['J', 'Q', 'K'].includes(RANK_SHORT[up.value]) ? '10' : RANK_SHORT[up.value]}`
