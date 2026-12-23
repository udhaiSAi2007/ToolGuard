import { randomUUID } from 'node:crypto'
import { expect, test } from '@playwright/test'

test.use({ trace: 'off', video: 'off', screenshot: 'off' })
const isolated = 'http://127.0.0.1:3002'
const mailpit = 'http://127.0.0.1:8025/api/v1'
async function readVerification(email: string) {
  const response = await fetch(mailpit + '/search?query=' + encodeURIComponent('to:' + email), {
    redirect: 'error',
  })
  const inbox = (await response.json()) as { messages: { ID: string; Subject: string }[] }
  const message = inbox.messages.find((m) => /verify your email/i.test(m.Subject))
  if (!message) return ''
  const body = (await (
    await fetch(mailpit + '/message/' + encodeURIComponent(message.ID), { redirect: 'error' })
  ).json()) as { Text: string }
  return body.Text.match(/\b\d{6}\b/)?.[0] ?? ''
}

test('create, verify, sign in and remove a synthetic account using the local UI', async ({ page, baseURL }) => {
  test.setTimeout(120000)
  test.skip(baseURL !== isolated, 'This test only runs in the isolated ToolGuard browser harness.')
  const config = await page.request.get('/api/auth/config', { maxRedirects: 0 })
  expect(config.ok()).toBe(true)
  expect(
    (await config.json()).testMode,
    'Refusing to sign up outside the isolated test database and local mail sandbox.',
  ).toBe(true)
  const email = 'browser-' + randomUUID() + '@example.test'
  const password = randomUUID() + randomUUID()
  await page.goto('/signup')
  await expect(page.locator('.auth-form button[type=submit]')).toBeEnabled()
  await page.getByLabel('Full name').fill('Synthetic Tester')
  await page.getByLabel('Email address').fill(email)
  await page.locator('#password').fill(password)
  await page.locator('#confirm').fill(password)
  const checks = page.getByRole('checkbox')
  await expect(checks).toHaveCount(2)
  for (const item of await checks.all()) {
    await expect(item).not.toBeChecked()
    await item.check()
  }
  await page.getByRole('button', { name: 'Create account', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Verify your email' })).toBeVisible({
    timeout: 20000,
  })
  await expect(page.getByRole('button', { name: /Resend in/ })).toBeDisabled()
  const session = () => page.request.get('/api/auth/get-session').then((res) => res.json())
  expect(await session()).toBeNull()
  let otp = ''
  await expect
    .poll(
      async () => {
        otp = await readVerification(email)
        return otp.length
      },
      { timeout: 15000 },
    )
    .toBe(6)
  // Single-field entry also exercises the paste/autofill distribution path.
  await page.getByLabel('Digit 1 of 6').fill(otp)
  await expect(page.getByLabel('Digit 6 of 6')).toBeFocused()
  await page.getByRole('button', { name: 'Verify email', exact: true }).click()
  await expect(page.getByText('Email verified. Sign in to continue.')).toBeVisible({
    timeout: 20000,
  })
  expect(await session()).toBeNull()
  await page.locator('#password').fill(password)
  await page.locator('.auth-form button[type=submit]').click()
  await expect(page.getByRole('heading', { name: 'Review Desk' })).toBeVisible({ timeout: 45000 })
  const user = await session()
  expect(user?.email === email).toBe(true)
  const demo = await page.context().newPage()
  await demo.goto('/demo')
  await expect(demo.locator('.qrow')).toHaveCount(14)
  await page.reload()
  await expect(page.getByText('My workspace', { exact: true })).toBeVisible()
  await expect(page.locator('.qrow')).toHaveCount(0)
  await demo.close()
  await page.goto('/desk#Settings')
  const picture = await page.locator('.profileMenu .avatar').screenshot()
  const upload = page.waitForResponse((res) => res.url() === isolated + '/api/profile')
  await page
    .locator('.preferences input[type=file]')
    .setInputFiles({ name: 'sample.png', mimeType: 'image/png', buffer: picture })
  expect((await upload).ok()).toBeTruthy()
  await expect(page.locator('.profileMenu img')).toBeVisible()
  await page.getByRole('button', { name: 'Remove photo' }).click()
  await expect(page.locator('.profileMenu span.avatar')).toBeVisible()
  await page.locator('.preferences').getByRole('button', { name: 'Notifications', exact: true }).click()
  const opt = page.getByRole('switch', { name: 'Email about blocked and pending actions' })
  await expect(opt).toHaveAttribute('aria-checked', 'false')
  await opt.click()
  await expect(opt).toBeEnabled()
  await expect(opt).toHaveAttribute('aria-checked', 'true')
  await page.getByRole('button', { name: 'Ask AI' }).click()
  await page.getByRole('button', { name: /Send a project brief/ }).click()
  await expect(page.locator('.tg-reply').last()).toContainText('Approval required')
  await expect
    .poll(async () => {
      const url = mailpit + '/search?query=' + encodeURIComponent('to:' + email)
      const messages = (await (await fetch(url, { redirect: 'error' })).json()).messages as Array<{
        Subject: string
      }>
      return messages.filter((m) => m.Subject.includes('Approval requested')).length
    })
    .toBe(1)
  await page.goto('/desk#Settings')
  await page.getByRole('button', { name: 'Privacy', exact: true }).click()
  await page.getByRole('button', { name: 'Delete account', exact: true }).click()
  await page.getByLabel('Current password').fill(password)
  await page.getByRole('button', { name: 'Hold to Delete', exact: true }).press('Enter')
  const removal = page.waitForResponse((res) => res.url() === isolated + '/api/auth/delete-user')
  await page.getByRole('button', { name: 'Confirm once', exact: true }).click()
  expect((await removal).ok()).toBe(true)
  await expect(page).toHaveURL(isolated + '/', { timeout: 20000 })
  expect(await session()).toBeNull()
})
