import { chromium } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'
const b = await chromium.launch()
const ctx = await b.newContext()
const p = await ctx.newPage()
for (const page of ['Review Desk', 'AI Chat', 'Audit Logs', 'Settings']) {
  await p.goto('http://127.0.0.1:3000/demo#' + encodeURIComponent(page))
  await p.locator('.shell').waitFor()
  const r = await new AxeBuilder({ page: p })
    .withRules(['aria-prohibited-attr', 'label-content-name-mismatch'])
    .analyze()
  for (const a of r.violations) console.log(page, a.id, JSON.stringify(a.nodes.map((n) => n.html)))
}
await b.close()
