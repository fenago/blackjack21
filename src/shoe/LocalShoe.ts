/**
 * Seeded, reproducible shoe (Lab, tests, `?shoe=local&seed=<n>`, Play fallback). ADR 0002.
 * Shoe N of a session is shuffled with seed mixSeed(seed, N), so shoe N is reproducible on its own
 * and every Lab lane with the same seed sees the same shoes, whatever its card consumption.
 * Pure: no Math.random, no Date.now.
 */
import type { Card, LocalShoeOptions, ShoeKind, ShoeProvider } from '@/types'
import { card, shoeCards } from './cards'
import { mixSeed, sfc32, shuffleInPlace } from './rng'

export class LocalShoe implements ShoeProvider {
  readonly kind: ShoeKind = 'local'
  private decks: number
  private readonly penetration: number
  private readonly seed: number
  private shoeIndex = 0
  private base: Card[]
  private cards: Card[]
  private dealt = 0
  private readonly rigged: boolean
  /** Times the mid-round safety net refilled the stock from the discards (should stay 0). */
  refills = 0

  constructor(opts: LocalShoeOptions, rigged?: Card[]) {
    this.decks = opts.decks
    this.penetration = opts.penetration
    this.seed = opts.seed >>> 0
    this.rigged = rigged !== undefined
    this.base = rigged ?? shoeCards(opts.decks)
    this.cards = this.base.slice()
    this.build()
  }

  /**
   * Rigged shoe for tests: deals exactly these codes, top card first. Reshuffling restarts the
   * same order. `penetration` defaults to 1 (the cut card is the end of the list).
   */
  static fromCodes(codes: string[], opts: Partial<LocalShoeOptions> = {}): LocalShoe {
    return new LocalShoe(
      { decks: opts.decks ?? 1, penetration: opts.penetration ?? 1, seed: opts.seed ?? 0 },
      codes.map(card),
    )
  }

  private build(): void {
    this.dealt = 0
    if (this.rigged) { this.cards = this.base.slice(); return }
    const cs = this.cards
    for (let i = 0; i < cs.length; i++) cs[i] = this.base[i]
    shuffleInPlace(cs, sfc32(mixSeed(this.seed, this.shoeIndex)))
  }

  /** Fresh shoe of `decks` decks, restarting at shoe 0 of this seed (same seed = same order). */
  async newShoe(decks: number): Promise<void> {
    this.newShoeSync(decks)
  }

  newShoeSync(decks: number = this.decks): void {
    if (!this.rigged && decks !== this.decks) {
      this.decks = decks
      this.base = shoeCards(decks)
      this.cards = this.base.slice()
    }
    this.shoeIndex = 0
    this.build()
  }

  async draw(n: number): Promise<Card[]> {
    return this.drawSync(n)
  }

  /** Synchronous draw (simulator, tests). Throws if fewer than `n` cards remain; never wraps. */
  drawSync(n: number): Card[] {
    if (n > this.cards.length - this.dealt) {
      throw new Error(`LocalShoe: cannot draw ${n}, only ${this.cards.length - this.dealt} left`)
    }
    const out = this.cards.slice(this.dealt, this.dealt + n)
    this.dealt += n
    return out
  }

  /**
   * Draw with the rules-spec section 3 safety net: if the stock runs out mid-round, the discard
   * tray (everything dealt except the `onTable` cards of the current round) is shuffled into a
   * new stock. Only possible at extreme penetration with few decks; counted in `refills`.
   */
  drawWithRefill(n: number, onTable: number): Card[] {
    if (n > this.cards.length - this.dealt) this.refill(onTable)
    return this.drawSync(n)
  }

  private refill(onTable: number): void {
    const cs = this.cards
    const discards = cs.slice(0, this.dealt - onTable)
    const table = cs.slice(this.dealt - onTable, this.dealt)
    const rest = cs.slice(this.dealt)
    const rng = sfc32(mixSeed(this.seed ^ 0x5bd1e995, this.shoeIndex * 1000 + this.refills))
    const stock = rest.concat(discards)
    shuffleInPlace(stock, rng)
    this.cards = table.concat(stock)
    this.dealt = table.length
    this.refills++
  }

  remaining(): number { return this.cards.length - this.dealt }
  size(): number { return this.cards.length }
  /** Cards dealt from the current shoe. */
  dealtCount(): number { return this.dealt }
  /** Index of the current shoe within this seed's session (0 = first). */
  currentShoeIndex(): number { return this.shoeIndex }

  /** True once dealt >= penetration x size (rules-spec section 3). Check between rounds only. */
  needsReshuffle(): boolean {
    return this.dealt >= this.penetration * this.cards.length
  }

  async reshuffle(): Promise<void> {
    this.reshuffleSync()
  }

  /** Next shoe of the session (all cards back, new shuffle). Between rounds only. */
  reshuffleSync(): void {
    this.shoeIndex++
    this.build()
  }
}
