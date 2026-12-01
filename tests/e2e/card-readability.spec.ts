/**
 * Card readability on the Play table (owner: Vera, qa-verification).
 *
 * Regression guard for Dr. Lee's 2026-12-01 report "Nobody can see the cards" (2000x1125, dark):
 * tiny SVG art without corner index, overlapped cards hiding rank/suit, dealer label under the sticky
 * header, action bar cut off, stray card back over the header, Surrender shown although not allowed.
 *
 * Run (no npm script needed; see docs/qa/test-plan.md):
 *   node tests/e2e/support/static-server.mjs --dir dist --port 4317 &
 *   BASE_URL=http://localhost:4317 npx playwright test tests/e2e/card-readability.spec.ts --project=desktop-chromium
 *
 * Card images: deckofcardsapi.com is blocked in CI/sandbox, so image requests are fulfilled from the
 * API's own GitHub repo (identical files), cached under playwright/.cache/card-images (gitignored).
 * Screenshots: docs/qa/reports/img/card-readability/<QA_RUN_LABEL|latest>/.
 */
import { expect, test, type Page, type TestInfo } from '@playwright/test'
import { execFileSync } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'

const GH_IMG = 'https://raw.githubusercontent.com/crobertsbmw/deckofcards/master/static/img/'
const CACHE_DIR = path.resolve('playwright/.cache/card-images')
const SHOT_DIR = path.resolve('docs/qa/reports/img/card-readability', process.env.QA_RUN_LABEL ?? 'latest')

/**
 * Viewports from the brief. minCardW: rendered card width floor in CSS px.
 * Floor rule (Ace's decision for Dr. Lee, 2026-12-01, QA report F1): at width >= 1280 the floor is
 * 120 px, except on short screens (viewport height < 800 px) where it is 96 px. Phone: 60 px.
 */
const VIEWPORTS = [
  { name: 'desktop-2000x1125', width: 2000, height: 1125, minCardW: 120, mobile: false },
  { name: 'desktop-1440x900', width: 1440, height: 900, minCardW: 120, mobile: false },
  { name: 'laptop-1280x720', width: 1280, height: 720, minCardW: 96, mobile: false }, // height < 800: 96 px floor (Ace, F1)
  { name: 'phone-390x844', width: 390, height: 844, minCardW: 60, mobile: true },
] as const

/**
 * Seeds found by scanning seeds 1-40 with the default rules (6D S17 DAS, no surrender):
 *  - seed 1:  dealer K + hole, player J,10 (two-card hand, player to act)
 *  - seed 7:  dealer 7 + hole, player 5,3 = hard 8 -> Hit gives a 3+ card hand
 *  - seed 21: dealer 8 + hole, player 8,8 -> Split
 * `deal-first-visit` keeps the first-visit intro open (what Dr. Lee saw on first load).
 */
const SCENARIOS: { name: string; seed: number; keepIntro?: boolean; surrenderOff?: boolean; play: (p: Page) => Promise<void> }[] = [
  { name: 'deal', seed: 1, play: async (_p: Page) => {} },
  // Late-surrender switch off (stored pref): Surrender must be hidden (RC-08).
  { name: 'deal-surrender-off', seed: 1, surrenderOff: true, play: async (_p: Page) => {} },
  // Dr. Lee's first look: the first-visit intro is still open (it pushes the table down).
  { name: 'deal-first-visit', seed: 1, keepIntro: true, play: async (_p: Page) => {} },
  {
    name: 'hit-3plus',
    seed: 7,
    play: async (p: Page) => {
      await p.getByRole('group', { name: 'Actions' }).getByRole('button', { name: /^hit\b/i }).click()
      await settle(p)
      // Hit once more while the hand is still low, to get a 4-card fan (deterministic for seed 7).
      const pill = (await p.getByTestId('player-hand').first().innerText()).match(/(?:Hard|Soft)\s+(\d+)/)
      if (pill && Number(pill[1]) <= 11) {
        await p.getByRole('group', { name: 'Actions' }).getByRole('button', { name: /^hit\b/i }).click()
        await settle(p)
      }
      expect(await p.getByTestId('player-hand').first().locator('[data-card]').count()).toBeGreaterThanOrEqual(3)
    },
  },
  {
    name: 'split',
    seed: 21,
    play: async (p: Page) => {
      await p.getByRole('group', { name: 'Actions' }).getByRole('button', { name: /^split\b/i }).click()
      await settle(p)
      await expect(p.getByTestId('player-hand')).toHaveCount(2)
    },
  },
]

type Rect = { x: number; y: number; width: number; height: number }
type CheckResult = { id: string; check: string; pass: boolean; detail: string }

// ---------------------------------------------------------------------------------------------
// Card image routing (API images -> GitHub mirror, cached on disk)
// ---------------------------------------------------------------------------------------------
async function routeCardImages(page: Page) {
  await page.route('**/deckofcardsapi.com/static/img/**', async (route) => {
    const file = path.basename(new URL(route.request().url()).pathname)
    if (!/^[A-Za-z0-9]+\.(png|svg)$/.test(file)) return route.fulfill({ status: 404 })
    const local = path.join(CACHE_DIR, file)
    if (!fs.existsSync(local)) {
      fs.mkdirSync(CACHE_DIR, { recursive: true })
      const part = `${local}.${process.pid}.part`
      try {
        execFileSync('curl', ['-sSfL', '--max-time', '30', '-o', part, GH_IMG + file])
        fs.renameSync(part, local)
      } catch {
        return route.fulfill({ status: 502, body: 'mirror download failed' })
      }
    }
    return route.fulfill({
      status: 200,
      body: fs.readFileSync(local),
      contentType: file.endsWith('.svg') ? 'image/svg+xml' : 'image/png',
      headers: { 'access-control-allow-origin': '*', 'cache-control': 'public, max-age=3600' },
    })
  })
  // ?shoe=local never needs the API; abort to keep runs hermetic.
  await page.route('**/deckofcardsapi.com/api/**', (route) => route.abort('blockedbyclient'))
}

// ---------------------------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------------------------

/** Wait until every card has stopped moving (rects identical across 2 samples) and images are decoded. */
async function settle(page: Page) {
  await expect
    .poll(
      async () =>
        page.evaluate(async () => {
          const snap = () =>
            [...document.querySelectorAll('[data-card], [data-testid="action-bar"] button')]
              .map((e) => {
                const r = e.getBoundingClientRect()
                return `${r.x.toFixed(1)},${r.y.toFixed(1)},${r.width.toFixed(1)}`
              })
              .join('|')
          const a = snap()
          await new Promise((r) => setTimeout(r, 180))
          const b = snap()
          const running = [...document.querySelectorAll('[data-card]')].some((e) => {
            const s = (e as HTMLElement).dataset.motionState
            return s === 'running' || s === 'entering'
          })
          const imgsPending = [...document.querySelectorAll('[data-card] img')].some((i) => !(i as HTMLImageElement).complete)
          return a === b && !running && !imgsPending
        }),
      { timeout: 10_000, intervals: [100, 200, 300] },
    )
    .toBe(true)
  // Flip (MV-02) is a nested transform; give it one more beat after rects settle.
  await page.waitForTimeout(250)
}

function intersects(a: Rect, b: Rect) {
  return a.x < b.x + b.width && a.x + a.width > b.x && a.y < b.y + b.height && a.y + a.height > b.y
}

async function shot(page: Page, info: TestInfo, name: string, clip?: Rect) {
  fs.mkdirSync(SHOT_DIR, { recursive: true })
  const file = path.join(SHOT_DIR, `${name}.png`)
  const buf = await page.screenshot({ path: file, clip, animations: 'allow' })
  await info.attach(name, { body: buf, contentType: 'image/png' })
  return path.relative(process.cwd(), file)
}

/** Geometry for one element: viewport fit + elementFromPoint at its center. */
async function hitTest(page: Page, selector: string) {
  return page.evaluate((sel) => {
    const header = document.querySelector('header')?.getBoundingClientRect() ?? null
    return [...document.querySelectorAll(sel)].map((el) => {
      const r = el.getBoundingClientRect()
      const cx = r.left + r.width / 2
      const cy = r.top + r.height / 2
      const inViewport = r.top >= 0 && r.left >= 0 && r.bottom <= window.innerHeight && r.right <= window.innerWidth && r.width > 0
      const topEl = inViewport ? document.elementFromPoint(cx, cy) : null
      const onTop = !!topEl && (topEl === el || el.contains(topEl))
      const headerOverlap = !!header && r.top < header.bottom && r.bottom > header.top && r.left < header.right && r.right > header.left
      const label = (el.getAttribute('aria-label') || (el as HTMLElement).innerText || el.tagName).trim().replace(/\s+/g, ' ').slice(0, 40)
      const coveredBy = topEl && !onTop ? `${topEl.tagName.toLowerCase()}${topEl.id ? '#' + topEl.id : ''}.${String(topEl.className).split(' ').slice(0, 3).join('.')}` : ''
      return {
        label,
        rect: { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height) },
        viewport: { w: window.innerWidth, h: window.innerHeight },
        inViewport,
        onTop,
        headerOverlap,
        coveredBy,
      }
    })
  }, selector)
}

/** Card facts: width, image load state, bbox-based unobscured width vs later siblings in the same hand. */
async function cardFacts(page: Page) {
  return page.evaluate(() => {
    const cards = [...document.querySelectorAll<HTMLElement>('[data-card]')]
    const groupOf = (el: Element) => el.closest('[data-testid="player-hand"], section[aria-label="Dealer"]') ?? el.parentElement?.parentElement ?? null
    return cards.map((el) => {
      const r = el.getBoundingClientRect()
      const group = groupOf(el)
      const siblings = cards.filter((c) => c !== el && groupOf(c) === group)
      // Cards later in DOM order are stacked above (z-index = slot index).
      const above = siblings.filter((c) => el.compareDocumentPosition(c) & Node.DOCUMENT_POSITION_FOLLOWING)
      // Subtract the x-intervals of cards above that overlap vertically; keep the largest contiguous strip.
      let segs: [number, number][] = [[r.left, r.right]]
      for (const c of above) {
        const o = c.getBoundingClientRect()
        if (o.top >= r.bottom || o.bottom <= r.top) continue
        const next: [number, number][] = []
        for (const [a, b] of segs) {
          if (o.right <= a || o.left >= b) next.push([a, b])
          else {
            if (o.left > a) next.push([a, o.left])
            if (o.right < b) next.push([o.right, b])
          }
        }
        segs = next
      }
      const visible = segs.reduce((m, [a, b]) => Math.max(m, b - a), 0)
      const faceUp = el.dataset.card !== 'back'
      const imgs = [...el.querySelectorAll('img')] as HTMLImageElement[]
      // The face image is the one whose src is not the card back.
      const face = imgs.find((i) => !/\/back\.(png|svg)/.test(i.currentSrc || i.src)) ?? null
      return {
        code: el.dataset.card ?? '?',
        label: el.getAttribute('aria-label') ?? '',
        group: group?.getAttribute('aria-label') ?? group?.getAttribute('data-testid') ?? '?',
        rect: { x: r.x, y: r.y, width: r.width, height: r.height },
        cssWidth: el.offsetWidth,
        faceUp,
        img: face ? { src: (face.currentSrc || face.src).split('/').pop(), complete: face.complete, naturalWidth: face.naturalWidth, w: face.getBoundingClientRect().width } : null,
        overlapped: above.length > 0,
        visibleW: visible,
        visibleRatio: r.width > 0 ? visible / r.width : 0,
        inViewport: r.left >= 0 && r.top >= 0 && r.right <= window.innerWidth && r.bottom <= window.innerHeight,
      }
    })
  })
}

/**
 * Pixel check: is there ink (rank/suit index) in the top-left corner of a face-up card?
 * Region: x 6%..34% (but never beyond the visible strip), y 4%..26% of the card. A card with only tiny
 * centred art (the SVG defect) has a blank corner (ink ~0%).
 */
async function cornerInk(page: Page, rect: Rect, visibleW: number) {
  const x = rect.x + rect.width * 0.06
  const w = Math.min(rect.width * 0.28, visibleW - rect.width * 0.06)
  const y = rect.y + rect.height * 0.04
  const h = rect.height * 0.22
  if (w < 4 || h < 4) return 0
  const buf = await page.screenshot({ clip: { x, y, width: w, height: h }, animations: 'allow' })
  return page.evaluate(async (b64) => {
    const img = new Image()
    img.src = `data:image/png;base64,${b64}`
    await img.decode()
    const c = document.createElement('canvas')
    c.width = img.naturalWidth
    c.height = img.naturalHeight
    const ctx = c.getContext('2d')!
    ctx.drawImage(img, 0, 0)
    const d = ctx.getImageData(0, 0, c.width, c.height).data
    let ink = 0
    for (let i = 0; i < d.length; i += 4) {
      const [r, g, bl] = [d[i], d[i + 1], d[i + 2]]
      const lum = 0.2126 * r + 0.7152 * g + 0.0722 * bl
      const sat = Math.max(r, g, bl) - Math.min(r, g, bl)
      if (lum < 110 || sat > 90) ink++
    }
    return ink / (d.length / 4)
  }, buf.toString('base64'))
}

// ---------------------------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------------------------
for (const vp of VIEWPORTS) {
  test.describe(`card readability @ ${vp.name}`, () => {
    test.use({
      viewport: { width: vp.width, height: vp.height },
      colorScheme: 'dark',
      ...(vp.mobile ? { isMobile: true, hasTouch: true, deviceScaleFactor: 2 } : { deviceScaleFactor: 1 }),
    })

    for (const sc of SCENARIOS) {
      test(`${sc.name} (seed ${sc.seed})`, async ({ page }, info) => {
        test.skip(info.project.name !== 'desktop-chromium', 'Viewports are set per test; run once on desktop-chromium.')
        test.setTimeout(90_000)
        const results: CheckResult[] = []
        const record = (id: string, check: string, pass: boolean, detail: string) => {
          results.push({ id, check, pass, detail })
          expect.soft(pass, `${id} ${check}: ${detail}`).toBe(true)
        }
        const tag = `${vp.name}-${sc.name}`

        await routeCardImages(page)
        if (sc.surrenderOff) {
          await page.addInitScript(() => {
            const k = 'bj21.prefs.v1'
            let prev: Record<string, unknown> = {}
            try { prev = JSON.parse(localStorage.getItem(k) ?? '{}') } catch { /* fresh */ }
            localStorage.setItem(k, JSON.stringify({ ...prev, lateSurrender: false }))
          })
        }
        await page.goto(`/?shoe=local&seed=${sc.seed}`)
        // Returning-player state: dismiss the first-visit intro like a player would.
        const gotIt = page.getByRole('button', { name: 'Got it' })
        if (!sc.keepIntro && (await gotIt.isVisible().catch(() => false))) await gotIt.click()

        // Pre-deal: the Deal control must be reachable without scrolling.
        await page.getByRole('button', { name: 'Add 10', exact: true }).click()
        const preDeal = await hitTest(page, '[data-testid="deal"]')
        record('RC-00', 'Deal button inside viewport and on top (pre-deal)', preDeal.length === 1 && preDeal.every((b) => b.inViewport && b.onTop && !b.headerOverlap), JSON.stringify(preDeal))
        await page.getByRole('button', { name: /^deal/i }).click()
        await settle(page)
        await sc.play(page)
        await settle(page)

        const fullShot = await shot(page, info, `${tag}`)

        // RC-01 / RC-02: images loaded and big enough
        const cards = await cardFacts(page)
        const faceUp = cards.filter((c) => c.faceUp)
        record('RC-01', 'Face-up card images loaded (naturalWidth > 0)', faceUp.length >= 3 && faceUp.every((c) => c.img && c.img.complete && c.img.naturalWidth > 0),
          faceUp.map((c) => `${c.code}:${c.img ? `${c.img.src} nw=${c.img.naturalWidth}` : 'NO <img> (text fallback?)'}`).join(', '))
        const tooSmall = cards.filter((c) => Math.min(c.rect.width, c.cssWidth) < vp.minCardW)
        record('RC-02', `Every card rendered >= ${vp.minCardW}px wide`, cards.length > 0 && tooSmall.length === 0,
          `widths: ${cards.map((c) => `${c.code}=${Math.round(Math.min(c.rect.width, c.cssWidth))}`).join(', ')}`)

        // RC-03: overlapped cards keep >= 50% of their width unobscured
        const overlapped = cards.filter((c) => c.overlapped)
        const hidden = overlapped.filter((c) => c.visibleRatio < 0.5)
        record('RC-03', 'Overlapped cards: unobscured width >= 50% of card width', hidden.length === 0,
          overlapped.length ? overlapped.map((c) => `${c.group}/${c.code}: ${Math.round(c.visibleW)}px = ${(c.visibleRatio * 100).toFixed(0)}%`).join(', ') : 'no overlapped cards')

        // RC-04: rank+suit index visible in the corner of every face-up, on-screen card (pixel check)
        const inks: string[] = []
        let inkFail = false
        for (const c of faceUp.filter((c) => c.inViewport)) {
          const ink = await cornerInk(page, c.rect, c.visibleW)
          inks.push(`${c.code}=${(ink * 100).toFixed(1)}%`)
          if (ink < 0.03) inkFail = true
        }
        record('RC-04', 'Corner index ink present on every face-up card (>= 3% of corner region)', inks.length > 0 && !inkFail, inks.join(', ') || 'no face-up card in viewport')

        // RC-05: dealer label fully inside the viewport and not under the header
        const dealer = await hitTest(page, 'section[aria-label="Dealer"] h2')
        record('RC-05', 'Dealer label fully in viewport, on top, not under header', dealer.length === 1 && dealer.every((d) => d.inViewport && d.onTop && !d.headerOverlap), JSON.stringify(dealer))

        // RC-06: every action button fully inside the viewport and on top
        const buttons = await hitTest(page, '[role="group"][aria-label="Actions"] button')
        const badButtons = buttons.filter((b) => !(b.inViewport && b.onTop && !b.headerOverlap))
        record('RC-06', 'Every action button fully in viewport and not covered', buttons.length >= 2 && badButtons.length === 0,
          badButtons.length ? JSON.stringify(badButtons) : `${buttons.length} buttons OK: ${buttons.map((b) => b.label).join(', ')}`)

        // RC-07: no card (incl. decorative backs / shoe) intersects the header
        const headerRect = await page.locator('header').first().boundingBox()
        const cardLike = await page.evaluate(() =>
          [...document.querySelectorAll('[data-card], #shoe-origin, img[src*="/back."]')].map((e) => {
            const r = e.getBoundingClientRect()
            return { what: (e as HTMLElement).dataset.card ?? (e.id || 'card-back img'), x: r.x, y: r.y, width: r.width, height: r.height }
          }),
        )
        const overHeader = headerRect ? cardLike.filter((c) => c.width > 0 && intersects(c, headerRect)) : []
        record('RC-07', 'No card element intersects the header', !!headerRect && overHeader.length === 0,
          `header=${JSON.stringify(headerRect && { y: headerRect.y, h: headerRect.height })}; offenders: ${overHeader.map((c) => `${c.what}@y=${Math.round(c.y)}`).join(', ') || 'none'}`)

        // RC-08: Dr. Lee's decision (2026-12-01): late surrender is offered at the Play table. Surrender is
        // visible when the "Late surrender" switch is on (default) and hidden when it is off.
        const surrender = await page.getByRole('group', { name: 'Actions' }).getByRole('button', { name: /surrender/i }).count()
        const wantSurrender = sc.surrenderOff ? 0 : 1
        record('RC-08', `Surrender ${wantSurrender ? 'visible (switch on)' : 'hidden (switch off)'}`, surrender === wantSurrender, `surrender buttons rendered: ${surrender}`)

        // Close-up of the table hands for human review
        const area = await page.evaluate(() => {
          const els = [...document.querySelectorAll('[data-card]')].map((e) => e.getBoundingClientRect())
          if (!els.length) return null
          const x = Math.max(0, Math.min(...els.map((r) => r.left)) - 16)
          const y = Math.max(0, Math.min(...els.map((r) => r.top)) - 40)
          const r = Math.min(window.innerWidth, Math.max(...els.map((r) => r.right)) + 120)
          const b = Math.min(window.innerHeight, Math.max(...els.map((r) => r.bottom)) + 16)
          return { x, y, width: r - x, height: b - y }
        })
        const closeShot = area && area.width > 10 && area.height > 10 ? await shot(page, info, `${tag}-closeup`, area) : null

        const summary = { viewport: vp.name, scenario: sc.name, seed: sc.seed, screenshots: [fullShot, closeShot], results, cards }
        fs.writeFileSync(path.join(SHOT_DIR, `${tag}.json`), JSON.stringify(summary, null, 2))
        await info.attach(`${tag}-results`, { body: JSON.stringify(summary, null, 2), contentType: 'application/json' })
      })
    }
  })
}
