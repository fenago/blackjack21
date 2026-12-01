import { chromium } from '@playwright/test'
const b = await chromium.launch()
const ctx = await b.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' })
await ctx.route('**/deckofcardsapi.com/**', r => r.fulfill({ status: 404 }))
for (let s = 1; s <= 40; s++) {
  const p = await ctx.newPage()
  await p.goto(`http://localhost:4317/?shoe=local&seed=${s}`)
  await p.getByRole('button', { name: 'Add 10', exact: true }).click()
  await p.getByTestId('deal').click()
  await p.waitForTimeout(900)
  const cards = await p.locator('.playing-card').evaluateAll(els => els.map(e => e.getAttribute('aria-label')))
  const acts = await p.locator('[data-action]').evaluateAll(els => els.filter(e=>e.getAttribute('aria-disabled')!=='true').map(e => e.dataset.action))
  const tot = await p.locator('[data-testid=player-hand]').allInnerTexts()
  console.log(s, JSON.stringify(cards), acts.join(','), tot.join('/').replace(/\s+/g,' '))
  await p.close()
}
await b.close()
