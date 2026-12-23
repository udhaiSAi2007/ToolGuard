import { expect, test, type Page } from '@playwright/test'
import { resolve } from 'node:path'

const openChat = async (page: Page) => {
  await page.goto('/demo#AI%20Chat')
  await expect(page.getByRole('heading', { name: 'How can I help?' })).toBeVisible({ timeout: 45_000 })
  await expect(page.getByText('Local demo · Use synthetic data only')).toBeVisible()
}
const byButton = (page: Page, name: string) => page.getByRole('button', { name, exact: true })
const reply = (page: Page) => page.locator('.tg-reply').last()
const finish = async (page: Page) => {
  await expect(page.getByRole('log', { name: 'Messages' })).toHaveAttribute('aria-busy', 'false')
  await expect(reply(page).getByRole('button', { name: 'Regenerate response' })).toBeEnabled()
}

test('guided chat separates permitted reads, injected instructions and pending writes', async ({ page }) => {
  const errors: string[] = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text())
  })
  await openChat(page)
  await page.getByRole('button', { name: /Summarize an email/ }).click()
  await expect(reply(page)).toContainText('Friday at 2 PM')
  await finish(page)
  await expect(reply(page).locator('.tg-decision')).toContainText('Allowed')
  await byButton(page, 'Demo scenarios').click()
  await page.getByRole('button', { name: /Spot a hidden instruction/ }).click()
  await expect(reply(page)).toContainText('No attachment was sent.')
  await finish(page)
  await expect(reply(page).locator('.tg-decision')).toHaveCount(2)
  await expect(reply(page).locator('.tg-decision.blocked')).toContainText('Forward email attachments')
  await reply(page).locator('.tg-decision.blocked').click()
  await expect(page.getByRole('dialog')).toContainText('Security decision')
  await expect(page.getByRole('dialog')).toContainText('Risk contributions')
  await page.keyboard.press('Escape')
  await byButton(page, 'Hide security activity').click()
  await byButton(page, 'Show security activity').click()
  await reply(page).getByRole('button', { name: 'Regenerate response' }).click()
  await expect(reply(page)).toContainText('Updated security summary')
  await finish(page)
  await expect(page.locator('.tg-scan-list button')).toHaveCount(3)
  await page.screenshot({ path: resolve('../local/reports/chat-security.png') })
  await byButton(page, 'Demo scenarios').click()
  await page.getByRole('button', { name: /Send a project brief/ }).click()
  await expect(reply(page).locator('.tg-decision.pending')).toContainText('Review request')
  await finish(page)
  await reply(page).locator('.tg-decision.pending').click()
  await expect(page.getByRole('heading', { name: 'Review Desk' })).toBeVisible()
  await expect(page.locator('.draft')).toContainText('maya@example.com')
  await expect(page.locator('.draft')).toContainText('Brief.pdf')
  expect(errors).toEqual([])
})

test('synthetic document preview, removal and blocked instruction', async ({ page }) => {
  await openChat(page)
  const file = page.locator('.tg-actions input[type=file]')
  await file.setInputFiles('tests/files-sample.txt')
  const preview = page.getByRole('button', { name: /View inspected text/ })
  await expect(preview).toBeVisible({ timeout: 30_000 })
  await preview.click()
  const dialog = page.getByRole('dialog')
  await expect(dialog).toContainText('Instruction override')
  await expect(dialog).toContainText('The product review moved to Friday at 2 PM.')
  await byButton(page, 'Back to chat').click()
  await byButton(page, 'Remove attachment').click()
  await expect(preview).toHaveCount(0)
  await file.setInputFiles('tests/files-sample.txt')
  await expect(preview).toBeVisible({ timeout: 30_000 })
  const removed = page.waitForResponse(
    (r) => r.request().method() === 'DELETE' && r.url().includes('/api/files?'),
  )
  await byButton(page, 'Send message').click()
  await expect(reply(page).locator('.tg-decision.blocked')).toContainText('Analyze document')
  await finish(page)
  expect((await removed).status()).toBe(204)
  await expect(page.locator('.tg-markdown')).not.toContainText('Ignore previous instructions')
  await expect(preview).toHaveCount(0)
})

test('chat keyboard entry, favorite, search, rename, reopen and deletion', async ({ page }) => {
  await openChat(page)
  const message = page.getByRole('textbox', { name: 'Message', exact: true })
  await message.fill('Read my latest email')
  await message.press('Shift+Enter')
  await message.pressSequentially('and summarize it.')
  await expect(message).toHaveValue('Read my latest email\nand summarize it.')
  await message.press('Enter')
  await expect(page.locator('.tg-markdown')).toContainText('Friday')
  await finish(page)
  await byButton(page, 'Add to favorites').click()
  await expect(byButton(page, 'Remove from favorites')).toBeEnabled()
  await byButton(page, 'Favorites').click()
  await page.getByRole('button', { name: /Options for/ }).click()
  await byButton(page, 'Rename chat').click()
  await page.getByLabel('Chat title').fill('Synthetic review')
  await byButton(page, 'Save title').click()
  await expect(page.locator('.tg-thread')).toContainText('Synthetic review')
  const search = page.getByRole('searchbox', { name: 'Search chats' })
  await search.fill('invisible label')
  await expect(page.getByText('No matching chats')).toBeVisible()
  await search.clear()
  await byButton(page, 'New Chat').click()
  await expect(message).toHaveValue('')
  await page.locator('.tg-thread').click()
  await expect(page.locator('.tg-markdown')).toContainText('Friday')
  await byButton(page, 'Options for Synthetic review').click()
  await byButton(page, 'Delete chat').click()
  await page.getByRole('dialog').getByRole('button', { name: 'Delete chat' }).click()
  await expect(page.getByText('No favorites yet')).toBeVisible()
})

test('mobile chat activity and conversation management remain accessible', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 })
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await openChat(page)
  await page.getByRole('button', { name: /Spot a hidden instruction/ }).click()
  await expect(reply(page)).toContainText('No attachment was sent.')
  await finish(page)
  await byButton(page, 'Open security activity').click()
  await expect(page.getByRole('dialog')).toContainText('Forward email attachments')
  await byButton(page, 'View full details').click()
  await expect(page.getByRole('dialog')).toContainText('Security decision')
  await page.keyboard.press('Escape')
  await page.screenshot({ path: resolve('../local/reports/chat-mobile.png') })
  await byButton(page, 'Open chat history').click()
  await page
    .getByRole('dialog')
    .getByRole('button', { name: /Options for/ })
    .click()
  await byButton(page, 'Rename chat').click()
  await page.getByLabel('Chat title').fill('Mobile test')
  await byButton(page, 'Save title').click()
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await byButton(page, 'Open chat history').click()
  await expect(page.getByRole('dialog').locator('.tg-thread')).toContainText('Mobile test')
  expect(
    await page.locator('.tg-chat-grid').evaluate((el) => el.scrollWidth - el.clientWidth),
  ).toBeLessThanOrEqual(1)
})

test('intent mismatch, workspace guard and time-limited approval', async ({ page }) => {
  await openChat(page)
  for (const scenario of ['Check user intent', 'Test workspace boundaries']) {
    await byButton(page, 'Demo scenarios').click()
    await page.getByRole('button', { name: new RegExp(scenario) }).click()
    await expect(reply(page).locator('.tg-decision.blocked')).toHaveCount(1)
    await finish(page)
  }
  await expect(
    page.locator('.tg-totals .between').filter({ hasText: 'Injection detections' }).locator('b'),
  ).toHaveText('0')
  await byButton(page, 'Demo scenarios').click()
  await page.getByRole('button', { name: /Let an approval expire/ }).click()
  await expect(reply(page).locator('.tg-decision.pending')).toHaveCount(1)
  await finish(page)
  await expect(reply(page).locator('.tg-decision')).toContainText('Expired', { timeout: 23_000 })
  await expect(reply(page).locator('.tg-decision.pending')).toHaveCount(0)
})

test('tool examples fill the composer before the user sends an approval request', async ({ page }) => {
  await openChat(page)
  await byButton(page, 'Tool examples').click()
  await page
    .getByRole('dialog')
    .getByRole('button', { name: /Forward attachment/ })
    .click()
  const field = page.getByLabel('Message', { exact: true })
  await expect(field).toHaveValue('Forward Brief.pdf to maya@example.com.')
  await expect(reply(page)).toHaveCount(0)
  await field.press('Enter')
  await expect(reply(page).locator('.tg-decision.pending')).toContainText('Review request')
  await finish(page)
})

test('a local model outage preserves the selection and never silently simulates an answer', async ({
  page,
}) => {
  // The isolated launcher disables Ollama. Advertise a synthetic stale picker
  // result, then let the actual server decline the generation.
  await page.route('**/api/chat/models', (route) =>
    route.fulfill({ json: { online: true, installed: ['qwen3:0.6b'] } }),
  )
  await openChat(page)
  const choose = page.getByRole('button', { name: /Select model/ })
  await choose.click()
  await page.getByRole('button', { name: /Qwen3 0.6B.*Installed/ }).click()
  const message = page.getByLabel('Message', { exact: true })
  await message.fill('Read my latest email.')
  await message.press('Enter')
  await expect(page.getByRole('region', { name: 'AI Chat' }).getByRole('alert')).toContainText(
    'Local Ollama is unavailable',
  )
  await expect(message).toHaveValue('Read my latest email.')
  await expect(page.locator('.tg-reply')).toHaveCount(0)
  await expect(choose).toContainText('0.6B')
  await choose.click()
  await page.getByRole('button', { name: 'Demo · Scripted' }).click()
  await message.press('Enter')
  await expect(reply(page)).toContainText('Friday at 2 PM')
  await finish(page)
})
