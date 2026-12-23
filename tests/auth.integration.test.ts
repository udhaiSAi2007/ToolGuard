import { randomUUID } from 'node:crypto'
import fs from 'node:fs'
import { parse } from 'dotenv'
import { base32 } from '@better-auth/utils/base32'
import { createOTP } from '@better-auth/utils/otp'
import pg from 'pg'
import { afterAll, describe, expect, it } from 'vitest'
import { initialize, run } from '../apps/gateway/service'
import type { Actor } from '../packages/core/types'
import { transact } from '../packages/database/store'

const conf = parse(fs.readFileSync('.env'))
for (const key of ['DATABASE_URL', 'GATEWAY_DATABASE_URL', 'MIGRATION_DATABASE_URL']) {
  const url = new URL(conf[key])
  if (url.hostname !== '127.0.0.1' || url.pathname !== '/toolguard_dev' || url.search)
    throw Error('Restricted to the project’s local test cluster.')
  url.pathname = '/toolguard_test'
  process.env[key] = url.href
}
const origin = 'http://127.0.0.1:3000'
Object.assign(process.env, {
  APP_MODE: 'development',
  BETTER_AUTH_SECRET: randomUUID() + randomUUID(),
  BETTER_AUTH_URL: origin,
  SMTP_HOST: '127.0.0.1',
  SMTP_PORT: '1025',
  SMTP_ALLOW_EXTERNAL: 'false',
  GOOGLE_CLIENT_ID: '',
  GOOGLE_CLIENT_SECRET: '',
})
const owner = new pg.Pool({ connectionString: process.env.MIGRATION_DATABASE_URL })
const email = 'auth-' + randomUUID() + '@example.test'
const password = randomUUID()
const freshPassword = randomUUID()
const signUp = { email, password, name: 'Synthetic Owner', termsAccepted: true, privacyAccepted: true }
const jar = new Map<string, string>()
const signed = () => [...jar.entries()].map(([key, value]) => key + '=' + value).join('; ')
async function call(route: string, body?: object, options: { origin?: string; cookie?: string } = {}) {
  const { GET, POST } = await import('../apps/web/app/api/auth/[...all]/route')
  const method = body ? 'POST' : 'GET'
  const response = await (body ? POST : GET)(
    new Request(origin + '/api/auth/' + route, {
      method,
      headers: {
        host: '127.0.0.1:3000',
        origin: options.origin ?? origin,
        'content-type': 'application/json',
        'user-agent': 'ToolGuard integration tests',
        cookie: options.cookie ?? signed(),
      },
      body: body ? JSON.stringify(body) : undefined,
    }),
  )
  for (const line of response.headers.getSetCookie()) {
    const pair = line.split(';')[0],
      pos = pair.indexOf('=')
    if (pair.slice(pos + 1)) jar.set(pair.slice(0, pos), pair.slice(pos + 1))
    else jar.delete(pair.slice(0, pos))
  }
  return response
}
async function code() {
  const response = await fetch(
    'http://127.0.0.1:8025/api/v1/search?query=' + encodeURIComponent('to:' + email),
  )
  const inbox = (await response.json()) as { messages: { ID: string; Subject: string }[] }
  const message = inbox.messages.find((m) => /verify your email|reset your password/i.test(m.Subject))
  if (!message) throw Error('The local OTP email was not captured.')
  const body = (await (await fetch('http://127.0.0.1:8025/api/v1/message/' + message.ID)).json()) as {
    Text: string
  }
  const otp = body.Text.match(/\b\d{6}\b/)?.[0]
  if (!otp) throw Error('Expected a six-digit verification code.')
  return otp
}
afterAll(async () => {
  await owner.query('delete from "user" where email=$1', [email])
  await owner.end()
})

describe('PostgreSQL and Mailpit integration', () => {
  it('checks migration ledger, restricted DB roles and RLS before signup', async () => {
    expect((await owner.query('select current_database() as db')).rows[0].db).toBe('toolguard_test')
    expect(
      (await owner.query('select count(*)::int as n from schema_migrations')).rows[0].n,
    ).toBeGreaterThanOrEqual(3)
    const gateway = new pg.Client({ connectionString: process.env.GATEWAY_DATABASE_URL })
    await gateway.connect()
    try {
      expect((await gateway.query('select * from audit_logs')).rowCount).toBe(0)
      await expect(gateway.query('select id from "user"')).rejects.toMatchObject({ code: '42501' })
      await expect(gateway.query('update audit_logs set id=id where false')).rejects.toMatchObject({
        code: '42501',
      })
    } finally {
      await gateway.end()
    }
  })
  it('rejects forged origins, absent consent and passwordless entry', async () => {
    expect((await call('sign-up/email', signUp, { origin: 'https://invalid.test' })).status).toBe(403)
    expect((await call('sign-up/email', { ...signUp, termsAccepted: false })).status).toBe(400)
    expect((await call('sign-in/email-otp', { email })).status).toBe(404)
  }, 15000)
  it('registers without a session, protects OTP storage and enforces the resend interval', async () => {
    expect((await call('sign-up/email', signUp)).status).toBe(200)
    expect(await (await call('get-session')).json()).toBeNull()
    expect((await call('sign-in/email', { email, password })).status).toBe(401)
    const value = (
      await owner.query('select value from verification where identifier=$1', [
        'email-verification-otp-' + email,
      ])
    ).rows[0].value
    const first = await code()
    expect(value.startsWith(first + ':')).toBe(false)
    expect(
      (await call('email-otp/send-verification-otp', { email, type: 'email-verification' })).status,
    ).toBe(429)
  }, 15000)
  it('denies incorrect and expired codes, verifies one replacement and refuses replay', async () => {
    const otp = await code()
    expect(
      (await call('email-otp/verify-email', { email, otp: otp === '000000' ? '111111' : '000000' })).status,
    ).toBe(400)
    await owner.query('update verification set "expiresAt"=now()-interval \'1 minute\' where identifier=$1', [
      'email-verification-otp-' + email,
    ])
    expect((await call('email-otp/verify-email', { email, otp })).status).toBe(400)
    const { keyed } = await import('../apps/web/auth')
    await owner.query('delete from rate_windows where key=$1', [keyed('verify:' + email)])
    expect(
      (await call('email-otp/send-verification-otp', { email, type: 'email-verification' })).status,
    ).toBe(200)
    const replacement = await code()
    expect((await call('email-otp/verify-email', { email, otp: replacement })).status).toBe(200)
    expect((await call('email-otp/verify-email', { email, otp: replacement })).status).toBe(400)
  }, 15000)
  it('issues an HTTP-only session and exports versioned consent and login records', async () => {
    const login = await call('sign-in/email', { email, password })
    expect(login.status).toBe(200)
    expect(/HttpOnly/i.test(login.headers.get('set-cookie') || '')).toBe(true)
    expect((await (await call('login-history')).json()).length).toBeGreaterThan(0)
    expect((await (await call('export')).json()).consents).toHaveLength(2)
    const sessions = await (await call('list-sessions')).json()
    expect(sessions.length).toBe(1)
    const real = (
      await owner.query('select token from "session" where "userId"=(select id from "user" where email=$1)', [
        email,
      ])
    ).rows[0]
    expect(real.token === sessions[0].token).toBe(false)
    expect((await call('revoke-session', { token: sessions[0].token })).status).toBe(200)
    expect((await call('export')).status).toBe(401)
    expect((await call('sign-in/email', { email, password })).status).toBe(200)
  }, 15000)
  it('persists local chat metadata and usage across isolated database transactions', async () => {
    const a: Actor = { ...(await (await call('get-session')).json()), demo: false }
    const tx = <R>(fn: (s: ReturnType<typeof initialize>) => R) =>
      transact(a.workspaceId, a.id, () => initialize(a), fn)
    const chatId = await tx((s) => {
      run(s, a, { type: 'preferences', values: { model: 'qwen3:0.6b' } })
      run(s, a, { type: 'chat', agentId: s.agents[0].id, text: 'Say hello.' }, Date.now(), {
        model: 'qwen3:0.6b',
        kind: 'chat',
        inputTokens: 7,
        outputTokens: 3,
        answer: 'Hello.',
        durationMs: 200,
        tokensPerSecond: 15,
      })
      return s.chats[0].id
    })
    await tx((s) => {
      const saved = s.chats.find((c) => c.id === chatId)!
      expect(saved.messages.at(-1)).toMatchObject({
        text: 'Hello.',
        generation: { model: 'qwen3:0.6b', outputTokens: 3 },
      })
      expect(s.preferences.model).toBe('qwen3:0.6b')
      expect(s.usage.localTokens).toBe(10)
      expect(s.audit[0].event).toBe('Local inference completed')
    })
  })
  it('persists chats and policies, isolates workspaces and serializes simultaneous approval attempts', async () => {
    const a: Actor = { ...(await (await call('get-session')).json()), demo: false }
    const tx = <R>(fn: (s: ReturnType<typeof initialize>) => R) =>
      transact(a.workspaceId, a.id, () => initialize(a), fn)
    const req = await tx((s) => {
      run(s, a, {
        type: 'savePolicy',
        policy: { ...s.policies[0], name: 'Test revision', operations: ['send', 'read'] },
      })
      run(s, a, { type: 'saveAgent', agent: { ...s.agents[0], operations: ['send'] } })
      run(s, a, {
        type: 'chat',
        agentId: s.agents[0].id,
        text: 'Send the project brief to maya@example.com.',
      })
      return s.requests[0].id
    })
    await expect(
      transact(
        randomUUID(),
        a.id,
        () => initialize(a),
        () => null,
      ),
    ).rejects.toMatchObject({ status: 403 })
    await expect(
      transact(
        a.workspaceId,
        randomUUID(),
        () => initialize(a),
        () => null,
      ),
    ).rejects.toMatchObject({ status: 403 })
    const raced = await Promise.allSettled(
      [1, 2, 3, 4].map(() => tx((s) => run(s, a, { type: 'approve', id: req }))),
    )
    expect(raced.filter((x) => x.status === 'fulfilled')).toHaveLength(1)
    await tx((s) => {
      expect(s.chats[0].messages).toHaveLength(2)
      expect(s.policyHistory[0].version).toBe(1)
      expect(s.policies[0].operations).toEqual(['send', 'read'])
      expect(s.agents[0].operations).toEqual(['send'])
      expect(s.requests[0].status).toBe('executed')
      expect(Object.keys(s.receipts)).toHaveLength(1)
      expect(s.audit.filter((e) => e.event === 'Execution completed')).toHaveLength(1)
      run(s, a, { type: 'clearChats' })
    })
    await tx((s) => expect(s.chats).toHaveLength(0))
    await owner.query("update workspace_members set role_name='viewer' where user_id=$1", [a.id])
    await expect(tx(() => null)).rejects.toMatchObject({ status: 403 })
    await owner.query("update workspace_members set role_name='owner' where user_id=$1", [a.id])
  }, 20000)
  it('revokes active sessions and invalidates the old password after a single-use reset', async () => {
    const session = signed()
    expect((await call('revoke-sessions', {})).status).toBe(200)
    expect((await call('export', undefined, { cookie: session })).status).toBe(401)
    expect((await call('email-otp/request-password-reset', { email })).status).toBe(200)
    const otp = await code()
    expect((await call('email-otp/reset-password', { email, otp, password: freshPassword })).status).toBe(200)
    expect((await call('email-otp/reset-password', { email, otp, password: freshPassword })).status).toBe(400)
    expect((await call('sign-in/email', { email, password })).status).toBe(401)
    expect((await call('sign-in/email', { email, password: freshPassword })).status).toBe(200)
  }, 20000)
  it('requires a second factor after enrollment and consumes a single backup code', async () => {
    const enroll = await call('two-factor/enable', { password: freshPassword })
    expect(enroll.status).toBe(200)
    const setup = await enroll.json()
    const key = new URL(setup.totpURI).searchParams.get('secret')!
    const code = await createOTP(base32.decode(key)).totp()
    expect((await call('two-factor/verify-totp', { code })).status).toBe(200)
    expect((await call('sign-out', {})).status).toBe(200)
    const challenge = await call('sign-in/email', { email, password: freshPassword })
    expect((await challenge.json()).twoFactorRedirect).toBe(true)
    expect((await call('export')).status).toBe(401)
    expect((await call('two-factor/verify-backup-code', { code: setup.backupCodes[0] })).status).toBe(200)
    expect((await call('two-factor/disable', { password: freshPassword })).status).toBe(200)
  }, 20000)
  it('requires the current password for deletion and cascades to owned rows', async () => {
    const user = await (await call('get-session')).json()
    expect((await call('delete-user', {})).status).toBe(400)
    expect((await call('delete-user', { password: freshPassword })).status).toBe(200)
    expect((await call('export')).status).toBe(401)
    expect((await owner.query('select 1 from "user" where email=$1', [email])).rowCount).toBe(0)
    expect(
      (await owner.query('select 1 from audit_logs where workspace_id=$1', [user.workspaceId])).rowCount,
    ).toBe(0)
  }, 15000)
})
