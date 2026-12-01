// @vitest-environment node
import type { ShoeNotice } from '@/types'
import { ApiShoe, card } from '@/shoe'

type Reply = { status?: number; body?: unknown; html?: string; reject?: Error; hang?: boolean }

/** Mock fetch: replies are consumed in order; the last one repeats. Records URLs. */
function mockFetch(replies: Reply[]) {
  const urls: string[] = []
  let i = 0
  const fn = vi.fn(async (url: string, init?: { signal?: AbortSignal }) => {
    urls.push(url)
    const r = replies[Math.min(i++, replies.length - 1)]
    if (r.reject) throw r.reject
    if (r.hang) {
      return new Promise<Response>((_, rej) => init?.signal?.addEventListener('abort', () => rej(new Error('aborted'))))
    }
    const status = r.status ?? 200
    const text = r.html ?? JSON.stringify(r.body)
    return new Response(text, { status, headers: { 'content-type': r.html ? 'text/html' : 'application/json' } })
  })
  return { fn: fn as unknown as typeof fetch, urls, calls: () => fn.mock.calls.length }
}

const created = (id = 'abc123', remaining = 312) => ({ body: { success: true, deck_id: id, shuffled: true, remaining } })
const drew = (codes: string[], remaining: number, id = 'abc123') =>
  ({ body: { success: true, deck_id: id, cards: codes.map(card), remaining } })

function make(replies: Reply[], extra: Partial<ConstructorParameters<typeof ApiShoe>[0]> = {}) {
  const f = mockFetch(replies)
  const notices: ShoeNotice[] = []
  const sleeps: number[] = []
  const shoe = new ApiShoe(
    { decks: 6, penetration: 0.75, fallbackSeed: 7, onNotice: (n) => notices.push(n), ...extra },
    { fetch: f.fn, sleep: async (ms) => { sleeps.push(ms) }, log: () => {} },
  )
  return { shoe, f, notices, sleeps }
}

describe('ApiShoe', () => {
  it('happy path: new shoe, 4-card deal, remaining decrements', async () => {
    const { shoe, f, notices } = make([created(), drew(['KS', '2H', 'AC', '0D'], 308)])
    await shoe.newShoe(6)
    expect(f.urls[0]).toBe('https://deckofcardsapi.com/api/deck/new/shuffle/?deck_count=6')
    const cs = await shoe.draw(4)
    expect(f.urls[1]).toBe('https://deckofcardsapi.com/api/deck/abc123/draw/?count=4')
    expect(cs.map((c) => c.code)).toEqual(['KS', '2H', 'AC', '0D'])
    expect(shoe.remaining()).toBe(308)
    expect(shoe.size()).toBe(312)
    expect(shoe.kind).toBe('api')
    expect(notices).toEqual([{ type: 'new-shoe', reason: 'started' }])
  })

  it('uses an injected base URL (Netlify proxy later) and creates the deck lazily on first draw', async () => {
    const { shoe, f } = make([created('zz'), drew(['5S'], 311, 'zz')], { baseUrl: '/api/deck-proxy/' })
    await shoe.draw(1)
    expect(f.urls).toEqual(['/api/deck-proxy/deck/new/shuffle/?deck_count=6', '/api/deck-proxy/deck/zz/draw/?count=1'])
  })

  it('404 on draw: creates a new shoe silently, redraws, emits new-shoe expired', async () => {
    const { shoe, f, notices } = make([created('old'), { status: 404, body: { success: false, error: 'Deck ID does not exist.' } }, created('fresh'), drew(['9C'], 311, 'fresh')])
    await shoe.newShoe(6)
    const cs = await shoe.draw(1)
    expect(cs[0].code).toBe('9C')
    expect(f.urls[3]).toBe('https://deckofcardsapi.com/api/deck/fresh/draw/?count=1')
    expect(notices).toContainEqual({ type: 'new-shoe', reason: 'expired' })
    expect(shoe.kind).toBe('api')
  })

  it('two network failures then success: retries with 300/900 ms backoff, no fallback', async () => {
    const { shoe, notices, sleeps } = make([created(), { reject: new TypeError('Failed to fetch') }, { reject: new TypeError('Failed to fetch') }, drew(['2S'], 311)])
    await shoe.newShoe(6)
    const cs = await shoe.draw(1)
    expect(cs[0].code).toBe('2S')
    expect(sleeps).toEqual([300, 900])
    expect(notices.filter((n) => n.type === 'retrying')).toEqual([{ type: 'retrying', attempt: 1 }, { type: 'retrying', attempt: 2 }])
    expect(shoe.kind).toBe('api')
  })

  it('three failures: falls back to LocalShoe, emits fallback-local, later draws never call fetch', async () => {
    const { shoe, f, notices } = make([created(), { reject: new TypeError('offline') }])
    await shoe.newShoe(6)
    const cs = await shoe.draw(4)
    expect(cs).toHaveLength(4)
    expect(shoe.kind).toBe('local')
    expect(shoe.isFallback).toBe(true)
    expect(notices.some((n) => n.type === 'fallback-local')).toBe(true)
    const calls = f.calls()
    await shoe.draw(2)
    await shoe.reshuffle()
    expect(f.calls()).toBe(calls)
    expect(shoe.remaining()).toBe(312)
  })

  it('fallback is seeded: the same fallbackSeed deals the same cards', async () => {
    const a = make([{ reject: new TypeError('offline') }])
    const b = make([{ reject: new TypeError('offline') }])
    expect((await a.shoe.draw(6)).map((c) => c.code)).toEqual((await b.shoe.draw(6)).map((c) => c.code))
  })

  it('HTML 500 body is handled as a non-JSON error (retried, then fallback)', async () => {
    const { shoe, notices } = make([created(), { status: 500, html: '<html>Server Error</html>' }])
    await shoe.newShoe(6)
    await shoe.draw(1)
    expect(shoe.kind).toBe('local')
    const fb = notices.find((n) => n.type === 'fallback-local')
    expect(fb && 'reason' in fb && fb.reason).toMatch(/non-JSON/)
  })

  it('HTTP 200 with success:false or a short draw is a failure; partial cards are never used', async () => {
    const { shoe } = make([created(), { body: { success: false, error: 'Not enough cards', cards: [card('AS')], remaining: 0 } }, drew(['AS'], 310), drew(['3S', '4S'], 308)])
    await shoe.newShoe(6)
    const cs = await shoe.draw(2)
    expect(cs.map((c) => c.code)).toEqual(['3S', '4S'])
  })

  it('times out a hanging request (AbortController) and retries', async () => {
    const { shoe } = make([created(), { hang: true }, drew(['7H'], 311)], { timeoutMs: 20 })
    await shoe.newShoe(6)
    expect((await shoe.draw(1))[0].code).toBe('7H')
  })

  it('cut card from the API remaining field; reshuffle rebuilds the whole shoe', async () => {
    const { shoe, f, notices } = make([created(), drew(Array(234).fill('2S'), 78), { body: { success: true, deck_id: 'abc123', shuffled: true, remaining: 312 } }])
    await shoe.newShoe(6)
    await shoe.draw(234)
    expect(shoe.needsReshuffle()).toBe(true)
    await shoe.reshuffle()
    expect(f.urls[2]).toBe('https://deckofcardsapi.com/api/deck/abc123/shuffle/')
    expect(shoe.needsReshuffle()).toBe(false)
    expect(notices).toContainEqual({ type: 'reshuffled' })
  })

  it('rejects a draw larger than the remaining shoe without calling the API', async () => {
    const { shoe, f } = make([created('x', 3)])
    await shoe.newShoe(6)
    await expect(shoe.draw(4)).rejects.toThrow(/cannot draw/)
    expect(f.calls()).toBe(1)
  })
})
