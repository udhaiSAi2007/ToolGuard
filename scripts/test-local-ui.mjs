import { chromium, expect } from '@playwright/test'
import { resolve } from 'node:path'
import { writeFileSync } from 'node:fs'
process.env.PLAYWRIGHT_BROWSERS_PATH = resolve('../local/cache/pw')
process.env.TEMP = process.env.TMP = resolve('../local/temporary')
const marker = resolve('../local/reports/local-ui.json')
writeFileSync(marker, JSON.stringify({ complete: false }))
const browser = await chromium.launch()
try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } })
  page.setDefaultTimeout(18000)
  const failures = []
  page.on('pageerror', () => failures.push('browser error'))
  await page.goto('http://127.0.0.1:3000/demo#AI%20Chat')
  const choose = page.getByRole('button', { name: /Select model/ })
  await choose.click()
  await page.getByRole('button', { name: /Qwen3 0.6B.*Installed/i }).click()
  await expect(choose).toContainText('0.6B')
  await page
    .getByLabel('Message', { exact: true })
    .fill('Say hello in one short sentence about a mint garden.')
  await page.getByRole('button', { name: 'Send message', exact: true }).click()
  await expect(page.locator('.tg-reply .tg-note').last()).toContainText('tok/s', { timeout: 155000 })
  await page.reload()
  await expect(choose).toContainText('0.6B')
  for (const width of [1440, 390]) {
    await page.setViewportSize({ width, height: width === 390 ? 844 : 900 })
    await choose.click()
    await expect(page.getByText('Ollama · Local connection')).toBeVisible()
    const unavailable = page.getByRole('button', { name: /Qwen3 8B/ })
    await expect(unavailable).toBeDisabled()
    await expect
      .poll(async () => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
      .toBe(true)
    await page.waitForTimeout(450)
    await page.screenshot({ path: resolve('../local/reports/qwen-' + width + '.png') })
    await page.keyboard.press('Escape')
  }
  expect(failures).toHaveLength(0)
  writeFileSync(marker, JSON.stringify({ complete: true, widths: [1440, 390] }))
  console.log('Local Qwen browser reply, saved model and desktop/mobile picker passed.')
} finally {
  await browser.close()
}
