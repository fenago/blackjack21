/**
 * Deck of Cards API shoe for Play (ADR 0002, ADR 0006, docs/deck-of-cards-api.md).
 *
 * - Checks `success` on every response (HTTP 200 can be an error); wraps JSON parsing (HTML 500s).
 * - Per-request timeout (default 5 s) with AbortController.
 * - Retries a failed request (default 2 retries, backoff 300 ms then 900 ms), emitting `retrying`.
 * - 404 / expired deck: creates a new API shoe silently, emits `new-shoe` (reason 'expired').
 * - Falls back to a seeded LocalShoe for the rest of the session when a request still fails after
 *   its retries, or when failed attempts in the session reach `failuresBeforeFallback` (default 3).
 *   Emits `fallback-local`; `kind` becomes 'local'. A round in progress continues from the new shoe.
 * - Never uses /pile/ or /return/ (broken with multiple decks).
 */
import type { ApiShoeOptions, Card, ShoeKind, ShoeNotice, ShoeProvider } from '@/types'
import { LocalShoe } from './LocalShoe'

const DEFAULT_BASE = 'https://deckofcardsapi.com/api'
const BACKOFF_MS = [300, 900]

interface ApiResp {
  success: boolean
  deck_id?: string
  remaining?: number
  cards?: Card[]
  error?: string
}

/** Error from one API attempt. `expired` = 404 / unknown deck id. */
export class ApiShoeError extends Error {
  readonly status: number
  readonly expired: boolean
  constructor(message: string, status: number, expired = false) {
    super(message)
    this.name = 'ApiShoeError'
    this.status = status
    this.expired = expired
  }
}

/** Side effects ApiShoe needs; injectable for tests. */
export interface ApiShoeDeps {
  fetch?: typeof fetch
  sleep?: (ms: number) => Promise<void>
  log?: (...args: unknown[]) => void
}

export class ApiShoe implements ShoeProvider {
  private readonly opts: Required<Omit<ApiShoeOptions, 'onNotice' | 'baseUrl'>> & { baseUrl: string }
  private readonly onNotice: (n: ShoeNotice) => void
  private readonly fetchFn: typeof fetch
  private readonly sleep: (ms: number) => Promise<void>
  private readonly log: (...args: unknown[]) => void
  private deckId = ''
  private decks: number
  private left = 0
  private fallback: LocalShoe | null = null
  private failures = 0

  constructor(options: ApiShoeOptions, deps: ApiShoeDeps = {}) {
    this.decks = options.decks
    this.opts = {
      decks: options.decks,
      penetration: options.penetration,
      baseUrl: (options.baseUrl ?? DEFAULT_BASE).replace(/\/+$/, ''),
      timeoutMs: options.timeoutMs ?? 5000,
      retries: options.retries ?? 2,
      failuresBeforeFallback: options.failuresBeforeFallback ?? 3,
      fallbackSeed: options.fallbackSeed ?? Math.floor(Math.random() * 0x1_0000_0000),
    }
    this.onNotice = options.onNotice ?? (() => {})
    this.fetchFn = deps.fetch ?? ((...a: Parameters<typeof fetch>) => fetch(...a))
    this.sleep = deps.sleep ?? ((ms) => new Promise((res) => setTimeout(res, ms)))
    this.log = deps.log ?? ((...a: unknown[]) => console.warn('[ApiShoe]', ...a))
  }

  /** 'api' until the session falls back to the local shoe. */
  get kind(): ShoeKind {
    return this.fallback ? 'local' : 'api'
  }

  /** True after the fallback to LocalShoe. */
  get isFallback(): boolean {
    return this.fallback !== null
  }

  async newShoe(decks: number): Promise<void> {
    this.decks = decks
    if (this.fallback) { await this.fallback.newShoe(decks); this.onNotice({ type: 'new-shoe', reason: 'started' }); return }
    try {
      await this.create()
      this.onNotice({ type: 'new-shoe', reason: 'started' })
    } catch (e) {
      await this.goLocal(e)
    }
  }

  async draw(n: number): Promise<Card[]> {
    if (this.fallback) return this.fallback.draw(n)
    try {
      if (!this.deckId) await this.create()
      if (n > this.left) throw new RangeError(`ApiShoe: cannot draw ${n}, only ${this.left} left`)
      return await this.drawFromApi(n)
    } catch (e) {
      if (e instanceof RangeError) throw e
      await this.goLocal(e)
      return this.fallback!.draw(n)
    }
  }

  remaining(): number {
    return this.fallback ? this.fallback.remaining() : this.left
  }

  size(): number {
    return this.fallback ? this.fallback.size() : this.decks * 52
  }

  needsReshuffle(): boolean {
    if (this.fallback) return this.fallback.needsReshuffle()
    const size = this.decks * 52
    return size - this.left >= this.opts.penetration * size
  }

  async reshuffle(): Promise<void> {
    if (!this.fallback) {
      try {
        if (!this.deckId) await this.create()
        else {
          const r = await this.request(`/deck/${this.deckId}/shuffle/`, true)
          this.left = r.remaining ?? this.decks * 52
        }
      } catch (e) {
        await this.goLocal(e)
      }
    } else {
      await this.fallback.reshuffle()
    }
    this.onNotice({ type: 'reshuffled' })
  }

  /* ---------------------------------------------------------------- */

  private async create(): Promise<void> {
    const r = await this.request(`/deck/new/shuffle/?deck_count=${this.decks}`, false)
    if (!r.deck_id) throw new ApiShoeError('missing deck_id', 200)
    this.deckId = r.deck_id
    this.left = r.remaining ?? this.decks * 52
  }

  private async drawFromApi(n: number): Promise<Card[]> {
    const r = await this.request(`/deck/${this.deckId}/draw/?count=${n}`, true, n)
    this.left = r.remaining ?? this.left - n
    return r.cards!
  }

  /**
   * One logical call with retries. On 404 for a deck call, recreate the deck once and repeat the
   * call on the new deck (draws are then served from a fresh shoe; emits `new-shoe` 'expired').
   */
  private async request(path: string, deckCall: boolean, expectCards?: number): Promise<ApiResp> {
    let recreated = false
    let attempt = 0
    for (;;) {
      try {
        return await this.attempt(path, expectCards)
      } catch (e) {
        if (e instanceof ApiShoeError && e.expired && deckCall && !recreated) {
          recreated = true
          this.log('deck expired, creating a new shoe')
          await this.create()
          this.onNotice({ type: 'new-shoe', reason: 'expired' })
          path = path.replace(/\/deck\/[^/]+\//, `/deck/${this.deckId}/`)
          continue
        }
        this.failures++
        this.log(`request failed (attempt ${attempt + 1}):`, e instanceof Error ? e.message : e)
        if (attempt >= this.opts.retries || this.failures >= this.opts.failuresBeforeFallback) throw e
        this.onNotice({ type: 'retrying', attempt: attempt + 1 })
        await this.sleep(BACKOFF_MS[Math.min(attempt, BACKOFF_MS.length - 1)])
        attempt++
      }
    }
  }

  private async attempt(path: string, expectCards?: number): Promise<ApiResp> {
    const ctrl = typeof AbortController === 'function' ? new AbortController() : null
    const timer = setTimeout(() => ctrl?.abort(), this.opts.timeoutMs)
    let res: Response
    try {
      res = await this.fetchFn(this.opts.baseUrl + path, ctrl ? { signal: ctrl.signal } : undefined)
    } catch (e) {
      throw new ApiShoeError(ctrl?.signal.aborted ? 'timeout' : `network: ${e instanceof Error ? e.message : String(e)}`, 0)
    } finally {
      clearTimeout(timer)
    }
    if (res.status === 404) throw new ApiShoeError('deck not found or expired', 404, true)
    let body: ApiResp
    try {
      body = (await res.json()) as ApiResp
    } catch {
      throw new ApiShoeError(`non-JSON response (HTTP ${res.status})`, res.status)
    }
    if (!res.ok) throw new ApiShoeError(`HTTP ${res.status}`, res.status)
    if (!body || body.success !== true) {
      const msg = body?.error ?? 'success:false'
      // The API reports unknown deck ids as success:false too.
      const expired = /does not exist|not found/i.test(msg)
      throw new ApiShoeError(msg, res.status, expired)
    }
    if (expectCards !== undefined && (!Array.isArray(body.cards) || body.cards.length !== expectCards)) {
      throw new ApiShoeError(`short draw: expected ${expectCards}`, res.status)
    }
    return body
  }

  private async goLocal(e: unknown): Promise<void> {
    if (this.fallback) return
    const reason = e instanceof Error ? e.message : String(e)
    this.log('falling back to the local shoe:', reason)
    const local = new LocalShoe({ decks: this.decks, penetration: this.opts.penetration, seed: this.opts.fallbackSeed })
    this.fallback = local
    this.onNotice({ type: 'fallback-local', reason })
  }
}
