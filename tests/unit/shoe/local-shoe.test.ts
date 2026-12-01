// @vitest-environment node
import { LocalShoe, card, mixSeed, randInt, sfc32, shuffleInPlace } from '@/shoe'
import { codesOf } from '../helpers'

const opts = { decks: 6, penetration: 0.75, seed: 21 }

describe('LocalShoe', () => {
  it('same seed -> identical 312 cards; different seed -> different order', () => {
    const a = codesOf(new LocalShoe(opts).drawSync(312))
    const b = codesOf(new LocalShoe(opts).drawSync(312))
    const c = codesOf(new LocalShoe({ ...opts, seed: 22 }).drawSync(312))
    expect(a).toEqual(b)
    expect(a).not.toEqual(c)
    expect([...a].sort()).toEqual([...c].sort()) // same multiset: 6 of every card
    expect(new Set(a).size).toBe(52)
  })

  it('remaining() + dealt = decks x 52 at every step; draw never wraps', async () => {
    const s = new LocalShoe(opts)
    expect(s.size()).toBe(312)
    for (let i = 0; i < 100; i++) {
      s.drawSync(3)
      expect(s.remaining() + s.dealtCount()).toBe(312)
    }
    s.drawSync(s.remaining())
    expect(() => s.drawSync(1)).toThrow(/cannot draw/)
    await expect(s.draw(1)).rejects.toThrow()
  })

  it('needsReshuffle flips exactly at the cut card (234 of 312 at 75%)', () => {
    const s = new LocalShoe(opts)
    s.drawSync(233)
    expect(s.needsReshuffle()).toBe(false)
    s.drawSync(1)
    expect(s.needsReshuffle()).toBe(true)
    s.reshuffleSync()
    expect(s.remaining()).toBe(312)
    expect(s.needsReshuffle()).toBe(false)
  })

  it('shoe N depends only on (seed, N), not on how many cards were drawn before', () => {
    const a = new LocalShoe(opts)
    const b = new LocalShoe(opts)
    a.drawSync(240); a.reshuffleSync()
    b.drawSync(250); b.reshuffleSync()
    expect(codesOf(a.drawSync(312))).toEqual(codesOf(b.drawSync(312)))
    expect(a.currentShoeIndex()).toBe(1)
  })

  it('newShoe restarts the seed sequence (Play ?shoe=local&seed=n is repeatable)', async () => {
    const s = new LocalShoe(opts)
    const first = codesOf(s.drawSync(10))
    await s.reshuffle()
    await s.newShoe(6)
    expect(codesOf(await s.draw(10))).toEqual(first)
    expect(s.kind).toBe('local')
  })

  it('fromCodes deals exactly the given order, top first', () => {
    const s = LocalShoe.fromCodes(['AS', '0H', '6D'])
    expect(codesOf(s.drawSync(2))).toEqual(['AS', '0H'])
    expect(codesOf(s.drawSync(1))).toEqual(['6D'])
    expect(s.needsReshuffle()).toBe(true)
  })

  it('builds cards in the exact API shape (ten = 0, aceDiamonds image)', () => {
    expect(card('0H')).toEqual({
      code: '0H', value: '10', suit: 'HEARTS',
      image: 'https://deckofcardsapi.com/static/img/0H.png',
      images: { svg: 'https://deckofcardsapi.com/static/img/0H.svg', png: 'https://deckofcardsapi.com/static/img/0H.png' },
    })
    expect(card('AD').image).toBe('https://deckofcardsapi.com/static/img/aceDiamonds.png')
    expect(card('KS')).toMatchObject({ value: 'KING', suit: 'SPADES' })
    expect(() => card('1X')).toThrow()
  })

  it('safety net: an empty stock mid-round refills from discards, never from table cards', () => {
    const s = new LocalShoe({ decks: 1, penetration: 0.9, seed: 5 })
    const before = s.drawSync(50)
    const table = before.slice(46) // pretend the last 4 dealt are on the table
    const more = s.drawWithRefill(5, 4) // needs 5, only 2 left
    expect(s.refills).toBe(1)
    expect(more).toHaveLength(5)
    // the 52-card multiset is intact and the table cards were not redealt
    expect(s.size()).toBe(52)
    // one deck: every card object is unique, so table cards must not reappear
    expect(more.some((c) => table.includes(c))).toBe(false)
    expect(new Set(more).size).toBe(5)
  })
})

describe('rng', () => {
  it('is deterministic and seeds decorrelate', () => {
    const a = sfc32(1), b = sfc32(1), c = sfc32(2)
    const xa = [a(), a(), a()], xb = [b(), b(), b()], xc = [c(), c(), c()]
    expect(xa).toEqual(xb)
    expect(xa).not.toEqual(xc)
    expect(mixSeed(21, 0)).not.toBe(mixSeed(21, 1))
  })

  it('randInt stays in range', () => {
    const r = sfc32(9)
    for (let i = 0; i < 10_000; i++) {
      const x = randInt(r, 7)
      expect(x >= 0 && x < 7).toBe(true)
    }
  })

  it('Fisher-Yates puts a given card in every position about equally often (chi-square)', () => {
    const N = 52, trials = 52_000
    const counts = new Array<number>(N).fill(0)
    const rng = sfc32(1234)
    const arr = Array.from({ length: N }, (_, i) => i)
    for (let t = 0; t < trials; t++) {
      for (let i = 0; i < N; i++) arr[i] = i
      shuffleInPlace(arr, rng)
      counts[arr.indexOf(0)]++
    }
    const e = trials / N
    const chi2 = counts.reduce((s, o) => s + ((o - e) * (o - e)) / e, 0)
    // 51 degrees of freedom: p = 0.001 critical value is about 87.0
    expect(chi2).toBeLessThan(87)
  })
})
