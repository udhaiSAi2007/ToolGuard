import { test, expect, type Page } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'
import fs from 'node:fs'
import type { WorkspaceState } from '../packages/core/types'
const out = '../local/reports/'
const byName = (p: Page, name: string) => p.getByRole('button', { name, exact: true })
async function open(page: Page) {
  await page.goto('/demo')
  await expect(page.locator('.qrow.selected')).toContainText('Send project brief', { timeout: 45000 })
  await page.evaluate(() => document.fonts.ready)
}
async function snapshot(page: Page) {
  return page.evaluate(
    async () =>
      await (
        await fetch('/api/workspace', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ type: 'state' }),
        })
      ).json(),
  ) as Promise<WorkspaceState>
}
const errors = new WeakMap<Page, string[]>()
test.beforeEach(({ page }) => {
  const issues: string[] = []
  errors.set(page, issues)
  page.on('pageerror', (e) => issues.push(e.message.slice(0, 180)))
  page.on('console', (m) => {
    if (m.type() === 'error') issues.push(m.text().slice(0, 180))
  })
})
test.afterEach(({ page }) => {
  expect(errors.get(page)).toEqual([])
})
test('queue selection, evidence sync, early release, keyboard confirmation and rejection', async ({
  page,
}) => {
  await open(page)
  await page.locator('.qrow').nth(1).click()
  await expect(page.locator('.draft')).toContainText('sam@example.com')
  await expect(page.locator('.evidence')).toContainText('research report')
  await byName(page, 'Sources').click()
  await expect(page.locator('.evidence')).toContainText('Research.pdf')
  await byName(page, 'History').click()
  await expect(page.locator('.evidence')).toContainText('Request evaluated')
  const hold = byName(page, 'Hold to Approve')
  await hold.click({ delay: 120 })
  await expect(page.locator('.qrow')).toHaveCount(14)
  await hold.focus()
  await page.keyboard.press('Enter')
  await byName(page, 'Confirm once').click()
  await expect(page.locator('.qrow')).toHaveCount(13)
  const s = await snapshot(page)
  expect(
    s.audit.filter((a) => a.event === 'Execution completed' && a.requestId === s.requests[1].id),
  ).toHaveLength(1)
  await byName(page, 'Reject').click()
  await expect(page.locator('.qrow')).toHaveCount(12)
})
test('holding cancels on Escape and then approves exactly once', async ({ page }) => {
  await open(page)
  const hold = byName(page, 'Hold to Approve')
  await hold.hover()
  await page.mouse.down()
  await page.keyboard.press('Escape')
  await page.waitForTimeout(1280)
  await page.mouse.up()
  await expect(page.locator('.qrow')).toHaveCount(14)
  await hold.click({ delay: 1370 })
  await expect(page.locator('.qrow')).toHaveCount(13)
  const s = await snapshot(page)
  expect(s.requests[0].status).toBe('executed')
  expect(
    s.audit.filter((a) => a.requestId === s.requests[0].id && a.event === 'Execution completed'),
  ).toHaveLength(1)
})
test('search, budget, settings, persistent preferences and keyboard navigation', async ({ page }) => {
  await open(page)
  await page.keyboard.press('Control+k')
  const search = page.getByRole('textbox', { name: 'Search workspace' })
  await search.fill('Usage and Budgets')
  await search.press('Enter')
  await page.getByRole('spinbutton').fill('900')
  await byName(page, 'Update budget').click()
  await expect(page.locator('.main-content')).toContainText('of $900')
  await byName(page, 'Open settings').click()
  await byName(page, 'Appearance').click()
  await page.getByRole('switch', { name: 'Reduce motion' }).click()
  await expect(page.locator('html')).toHaveAttribute('data-reduced', 'true')
  await page.getByRole('switch', { name: 'Reduce transparency' }).click()
  await expect(page.locator('.shell')).toHaveAttribute('data-opaque', 'true')
  await page.reload()
  await expect(page.locator('.shell')).toHaveAttribute('data-opaque', 'true')
  await expect(page.locator('html')).toHaveAttribute('data-reduced', 'true')
  await byName(page, 'Privacy').click()
  const download = page.waitForEvent('download')
  await byName(page, 'Export my data').click()
  expect((await download).suggestedFilename()).toBe('toolguard-data.json')
})
test('policy preview, agent grants, filters and audit export', async ({ page }) => {
  await open(page)
  await byName(page, 'Security Policies').click()
  await byName(page, 'Create policy').click()
  const form = page.getByRole('dialog')
  await form.getByLabel('Name', { exact: true }).fill('Read only')
  await form.getByLabel('Gmail').check()
  await byName(page, 'Preview changes').click()
  await expect(form).toContainText('Policy preview')
  await byName(page, 'Confirm policy').click()
  await expect(form).toBeHidden()
  await byName(page, 'AI Agents').click()
  await byName(page, 'Create agent').click()
  await form.getByLabel('Name', { exact: true }).fill('Synthetic tester')
  await form.getByLabel('Gmail').check()
  await form.getByLabel('Security policy').selectOption({ label: 'Read only' })
  await form.locator('summary').click()
  await expect(form.getByLabel('Send email')).not.toBeChecked()
  await form.getByLabel('List emails').uncheck()
  await byName(page, 'Save agent').click()
  await expect(form).toBeHidden()
  const created = page.locator('.cardGrid section').filter({ hasText: 'Synthetic tester' })
  await expect(created).toContainText('4 operations allowed')
  await created.getByRole('button', { name: 'Edit & history' }).click()
  await form.locator('summary').click()
  await expect(form.getByLabel('List emails')).not.toBeChecked()
  await expect(form.getByLabel('Read email')).toBeChecked()
  await page.keyboard.press('Escape')
  await byName(page, 'Audit Logs').click()
  await page.getByLabel('Search events').fill('Agent created')
  await expect(page.locator('.event').first()).toContainText('Agent created')
  const download = page.waitForEvent('download')
  await byName(page, 'CSV').click()
  expect((await download).suggestedFilename()).toBe('toolguard.csv')
})
test('all workspace screens at eight viewport widths with no horizontal overflow', async ({ page }) => {
  test.setTimeout(240000)
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await open(page)
  const failures: string[] = []
  const widths = [1440, 360, 390, 768, 1024, 1366, 1536, 1920]
  const pages = [
    'Review Desk',
    'Approval Queue',
    'Overview',
    'Security Events',
    'Audit Logs',
    'AI Agents',
    'Connected Tools',
    'Usage and Budgets',
    'Security Policies',
    'Settings',
    'AI Chat',
  ]
  for (const width of widths) {
    await page.setViewportSize({ width, height: width < 700 ? 844 : width === 1440 ? 1140 : 960 })
    for (const name of pages) {
      if (width <= 960) await byName(page, 'Open menu').click()
      await page.locator('aside nav').getByRole('button', { name, exact: true }).click()
      if (name === 'AI Chat') await expect(page.getByText('How can I help?', { exact: true })).toBeVisible()
      else await expect(page.getByRole('heading', { name, exact: true, level: 1 })).toBeVisible()
      const bad = await page.evaluate(() =>
        Array.from(
          document.querySelectorAll(
            'body,.pageContent,.main-content,.panel,.topbar,.tg-chat,.queueList,.qrow,.stat',
          ),
        )
          .filter((el) => el.clientWidth && el.scrollWidth > el.clientWidth + 3)
          .map((el) => el.className + ':' + el.scrollWidth + '>' + el.clientWidth),
      )
      if (bad.length) failures.push(width + ' ' + name + ' ' + bad.join(' '))
      if (
        width === 1440 ||
        ((width === 390 || width === 768 || width === 1366) &&
          ['Review Desk', 'AI Chat', 'Approval Queue'].includes(name))
      )
        await page.screenshot({ path: out + name.toLowerCase().replaceAll(' ', '-') + '-' + width + '.png' })
    }
  }
  fs.writeFileSync(out + 'viewports.json', JSON.stringify({ widths, pages, failures }, null, 2))
  expect(failures).toEqual([])
})
test('public pages, legal routes, keyboard flow and mobile sizing', async ({ page }) => {
  test.setTimeout(260000)
  for (const path of ['/', '/signup', '/login', '/terms', '/privacy', '/cookies', '/refunds']) {
    await page.goto(path, { waitUntil: 'domcontentloaded' })
    await expect(page.locator('h1')).toBeVisible()
    if (path === '/') {
      await byName(page, 'Injection').click()
      await expect(page.locator('.steps')).toContainText('Keep files private')
    }
    for (const width of [1440, 360, 390, 768, 1024, 1366, 1536, 1920]) {
      await page.setViewportSize({ width, height: 940 })
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width + 1)
      if (width === 1440 || width === 390) {
        const full = await page.evaluate(() => document.documentElement.scrollHeight)
        await page.setViewportSize({ width, height: full })
        await page.evaluate(() => document.fonts.ready)
        await page.screenshot({
          path: out + (path.slice(1) || 'landing') + '-' + width + '.png',
          animations: 'disabled',
        })
      }
    }
  }
})
test('automated accessibility checks', async ({ page }) => {
  test.setTimeout(160000)
  const findings = []
  for (const path of [
    '/',
    '/demo',
    '/demo#AI%20Chat',
    '/login',
    '/signup',
    '/demo#Settings',
    '/demo#Audit%20Logs',
    '/demo#Overview',
    '/demo#Security%20Events',
    '/demo#AI%20Agents',
    '/demo#Connected%20Tools',
    '/demo#Approval%20Queue',
    '/demo#Usage%20and%20Budgets',
    '/demo#Security%20Policies',
    '/terms',
    '/privacy',
    '/cookies',
    '/refunds',
  ]) {
    await page.goto(path)
    if (path.startsWith('/demo')) await page.locator('.shell').waitFor()
    await page.waitForTimeout(460)
    const results = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
      .analyze()
    for (const v of results.violations)
      findings.push({
        path,
        rule: v.id,
        impact: v.impact,
        count: v.nodes.length,
        selector: v.nodes[0].target,
        issue: v.nodes[0].failureSummary,
      })
  }
  fs.writeFileSync(out + 'accessibility.json', JSON.stringify(findings, null, 2))
  expect(findings.map((f) => f.path + ' ' + f.rule)).toEqual([])
})

test('monitoring periods, audit event timeline, filtered JSON and notifications', async ({ page }) => {
  await open(page)
  const s = await snapshot(page)
  await page.locator('aside nav').getByRole('button', { name: 'Overview', exact: true }).click()
  const period = page.getByLabel('Period', { exact: true })
  await period.selectOption('Last 30 days')
  await expect(page.locator('.trendSvg [role=img]')).toHaveCount(30)
  await expect(page.locator('.donut strong')).toHaveText(String(s.requests.length))
  await period.selectOption('Custom')
  const historical = new Date(s.requests.at(-1)!.createdAt)
  const label = new Date(+historical - historical.getTimezoneOffset() * 60000).toISOString().slice(0, 10)
  await page.getByLabel('From', { exact: true }).fill(label)
  await page.getByLabel('To', { exact: true }).fill(label)
  const total = s.requests.filter(
    (r) => new Date(r.createdAt).toDateString() === historical.toDateString(),
  ).length
  await expect(page.locator('.donut strong')).toHaveText(String(total))
  await expect(page.locator('.trendSvg [role=img]')).toHaveCount(1)
  await byName(page, 'Audit Logs').click()
  const r = s.requests[0]
  await page.getByLabel('Search events').fill(r.traceId)
  const event = page.locator('.event').filter({ hasText: 'Approval requested' })
  await event.click()
  const drawer = page.getByRole('dialog')
  await expect(drawer).toContainText('Status at event')
  await expect(drawer).toContainText('Trace timeline')
  await drawer.locator('.timeline button').filter({ hasText: 'Request evaluated' }).click()
  await expect(drawer.locator('.details h3').first()).toHaveText('Request evaluated')
  await page.setViewportSize({ width: 360, height: 800 })
  expect(await drawer.evaluate((el) => el.scrollWidth - el.clientWidth)).toBeLessThan(3)
  await expect(drawer.locator('dt').filter({ hasText: /^Workspace$/ })).toBeVisible()
  expect(
    await drawer
      .locator('dt')
      .first()
      .evaluate((el) => el.clientWidth),
  ).toBeGreaterThan(110)
  await page.screenshot({ path: out + 'audit-drawer-360.png', animations: 'disabled' })
  await page.keyboard.press('Escape')
  await page.setViewportSize({ width: 1440, height: 940 })
  const download = page.waitForEvent('download')
  await byName(page, 'JSON').click()
  const records = JSON.parse(fs.readFileSync(await (await download).path(), 'utf8'))
  expect(records).toHaveLength(2)
  expect(records[0].trace).toBe(r.traceId)
  expect(records[0]).not.toHaveProperty('draft')
  expect((await snapshot(page)).audit[0].event).toBe('Export authorized')
  await byName(page, 'Notifications').click()
  await byName(page, 'Mark all as read').click()
  await expect(page.locator('.bell .dot')).toHaveCount(0)
  await byName(page, 'Notifications').click()
  await expect(page.getByText('0 unread alerts')).toBeVisible()
})
