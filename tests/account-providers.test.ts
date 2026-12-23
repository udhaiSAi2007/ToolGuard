import { describe, expect, it } from 'vitest'
import { google } from 'better-auth/social-providers'
import { delivery, googleLogin, validLoginUrl } from '../apps/web/account-providers'

const origin = 'http://127.0.0.1:3000'
const oauth = { GOOGLE_CLIENT_ID: 'fixture.apps.googleusercontent.com', GOOGLE_CLIENT_SECRET: 'fixture' }
const smtp = {
  SMTP_HOST: 'smtp-relay.brevo.com',
  SMTP_USER: 'fixture',
  SMTP_PASSWORD: 'fixture',
  SMTP_PORT: '587',
  SMTP_FROM: 'verify@example.org',
  SMTP_ALLOW_EXTERNAL: 'true',
}
describe('account providers without external calls', () => {
  it('builds a Google login URL locally using the installed provider and limits scopes to identity', async () => {
    const config = googleLogin(oauth)!
    expect(config.disableImplicitSignUp).toBe(true)
    const provider = google(config)
    const url = await provider.createAuthorizationURL({
      state: 'local-fixture',
      codeVerifier: 'local-fixture'.repeat(5),
      redirectURI: origin + '/api/auth/callback/google',
    })
    expect(validLoginUrl(String(url), origin)).toBe(true)
    for (const [key, value] of [
      ['scope', 'openid email profile gmail.readonly'],
      ['redirect_uri', origin + '/desk'],
      ['state', ''],
      ['include_granted_scopes', 'true'],
      ['access_type', 'offline'],
      ['code_challenge', ''],
    ]) {
      const changed = new URL(url)
      changed.searchParams.set(key, value)
      expect(validLoginUrl(changed.href, origin)).toBe(false)
    }
  })
  it('keeps unconfigured sign-in and isolated tests local', () => {
    for (const env of [
      {},
      { ...oauth, GOOGLE_CLIENT_ID: 'invalid' },
      { ...oauth, GOOGLE_CLIENT_SECRET: '' },
      { ...oauth, APP_MODE: 'demo' },
      { ...oauth, TOOLGUARD_E2E: '1' },
      { ...oauth, NODE_ENV: 'test' },
    ])
      expect(googleLogin(env)).toBeUndefined()
  })
  it('never passes a password to Mailpit', () => {
    const { transport } = delivery({ ...smtp, SMTP_HOST: '127.0.0.1', SMTP_PORT: '1025' })
    expect(transport.auth).toBeUndefined()
    expect(transport.host).toBe('127.0.0.1')
  })
  it('can prepare only the approved provider with verified TLS and a single sender', () => {
    expect(delivery(smtp).transport).toMatchObject({
      port: 587,
      secure: false,
      requireTLS: true,
      tls: { rejectUnauthorized: true },
      disableFileAccess: true,
      disableUrlAccess: true,
    })
    expect(delivery({ ...smtp, SMTP_PORT: '465' }).transport.secure).toBe(true)
  })
  it.each([
    { SMTP_HOST: 'invalid.test' },
    { SMTP_PORT: '25' },
    { SMTP_ALLOW_EXTERNAL: 'false' },
    { SMTP_PASSWORD: '' },
    { SMTP_FROM: 'a@example.org,b@example.org' },
    { APP_MODE: 'demo' },
    { TOOLGUARD_E2E: '1' },
    { NODE_ENV: 'test' },
  ])('rejects invalid or isolated delivery %o', (override) => {
    expect(() => delivery({ ...smtp, ...override })).toThrow('External mail disabled')
  })
})
