import { chromium } from '@playwright/test'
const b = await chromium.launch({ args: ['--disable-gpu'] })
const page = await b.newPage({ viewport: { width: +process.argv[2] || 1440, height: 960 } })
page.on('pageerror', (e) => console.log(e.message.slice(0, 400)))
page.on('console', (m) => {
  if (['error', 'warning'].includes(m.type())) console.log(m.text().slice(0, 300))
})
page.on('response', async (r) => {
  if (r.status() >= 400) console.log(r.url(), r.status(), (await r.text().catch(() => '')).slice(0, 300))
})
await page.goto('http://127.0.0.1:3000' + (process.argv[3] || '/demo'), { timeout: 80000 })
await page.waitForSelector('h1', { timeout: 25000 }).catch(() => {})
await page.waitForTimeout(1700)
console.log((await page.locator('body').innerText()).slice(0, 1000))
await page.screenshot({ path: '../local/reports/view' + (process.argv[2] || 1440) + '.png' })
await b.close()
