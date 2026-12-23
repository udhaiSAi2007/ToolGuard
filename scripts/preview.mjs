import { chromium } from '@playwright/test'
const browser = await chromium.launch()
try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 1140 }, reducedMotion: 'reduce' })
  await page.goto('http://127.0.0.1:3000/demo')
  await page.getByText('Send project brief', { exact: true }).first().waitFor({ timeout: 60000 })
  await page.evaluate(() => document.fonts.ready)
  await page.screenshot({ path: 'apps/web/public/review.png' })
} finally {
  await browser.close()
}
