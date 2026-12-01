// @vitest-environment node
import { HiLoCounter, hiLoTag, snapshotOf } from '@/engine'
import { LocalShoe, cards, deckCodes } from '@/shoe'

describe('Hi-Lo', () => {
  it('tags 2-6 +1, 7-9 0, tens/faces/aces -1 (all ten codes 0,J,Q,K)', () => {
    expect(['2S', '3S', '4S', '5S', '6S'].map(hiLoTag)).toEqual([1, 1, 1, 1, 1])
    expect(['7S', '8S', '9S'].map(hiLoTag)).toEqual([0, 0, 0])
    expect(['0S', 'JS', 'QS', 'KS', 'AS'].map(hiLoTag)).toEqual([-1, -1, -1, -1, -1])
  })

  it('a full 6-deck shoe counts back to 0 (balanced)', () => {
    const shoe = new LocalShoe({ decks: 6, penetration: 0.75, seed: 3 })
    const c = new HiLoCounter()
    c.seeAll(shoe.drawSync(312))
    expect(c.running).toBe(0)
    expect(deckCodes().reduce((s, x) => s + hiLoTag(x), 0)).toBe(0)
  })

  it('true count = RC / decks remaining, truncated toward zero by default', () => {
    expect(snapshotOf(6, 156)).toMatchObject({ running: 6, trueCount: 2, trueExact: 2, decksRemaining: 3 })
    expect(snapshotOf(-5, 156).trueCount).toBe(-1)
    expect(snapshotOf(-5, 156, 'floor').trueCount).toBe(-2)
    expect(snapshotOf(5, 104, 'round').trueCount).toBe(3)
    expect(Object.is(snapshotOf(-1, 156).trueCount, 0)).toBe(true) // never -0
    expect(snapshotOf(8, 0).trueCount).toBe(416) // empty-shoe guard, no Infinity
  })

  it('snapshotWith adds visible cards without changing the running count; reset clears it', () => {
    const c = new HiLoCounter()
    c.seeAll(cards('2S', '3S'))
    expect(c.snapshotWith(cards('5D', 'KD', '6C'), 260)).toMatchObject({ running: 3, trueCount: 0, system: 'hilo' })
    expect(c.running).toBe(2)
    c.reset()
    expect(c.running).toBe(0)
  })
})
