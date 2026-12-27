import { hosted, browserDemo } from '../../../../mode'
import {
  auth,
  schema,
  currentUser,
  db,
  origins,
  google,
  checkRate,
  recordLogin,
  keyed,
} from '../../../../auth'
import { validLoginUrl } from '../../../../account-providers'
import { notice } from '../../../../auth-mail'
import { sql } from 'drizzle-orm'
import { z } from 'zod'

export const runtime = 'nodejs'
const email = z.email().max(254).toLowerCase()
const otp = z.string().regex(/^\d{6}$/)
const password = z.string().min(12).max(128)
const current = z.string().min(1).max(128)
const name = z
  .string()
  .trim()
  .min(1)
  .max(80)
  .regex(/^[^\p{Cc}]+$/u)
const consent = { termsAccepted: z.literal(true), privacyAccepted: z.literal(true) }
const post: Record<string, z.ZodType> = {
  'sign-up/email': z.object({ email, password, name, ...consent }),
  'sign-in/email': z.object({ email, password: current, rememberMe: z.boolean().optional() }),
  'sign-in/social': z
    .object({
      provider: z.literal(hosted ? 'github' : 'google'),
      requestSignUp: z.boolean().optional(),
      termsAccepted: z.boolean().optional(),
      privacyAccepted: z.boolean().optional(),
    })
    .refine((x) => (!hosted && !x.requestSignUp) || (x.termsAccepted && x.privacyAccepted))
    .transform((x) => ({
      provider: x.provider,
      requestSignUp: !!x.requestSignUp,
      callbackURL: '/desk',
      ...(hosted ? { errorCallbackURL: '/login?error=github' } : {}),
    })),
  'email-otp/send-verification-otp': z.object({ email, type: z.literal('email-verification') }),
  'email-otp/verify-email': z.object({ email, otp }),
  'email-otp/request-password-reset': z.object({ email }),
  'email-otp/reset-password': z.object({ email, password, otp }),
  'change-password': z
    .object({ currentPassword: current, newPassword: password })
    .transform((body) => ({ ...body, revokeOtherSessions: true })),
  'two-factor/enable': z.object({ password: current }),
  'two-factor/disable': z.object({ password: current }),
  'two-factor/verify-totp': z.object({ code: otp }),
  'two-factor/verify-backup-code': z.object({ code: z.string().min(4).max(128) }),
  'revoke-sessions': z.object({}),
  'sign-out': z.object({}),
  'revoke-session': z.object({ token: z.string().min(1).max(300) }),
  'update-user': z.object({ name }),
  'delete-user': z.object({ password: current }),
}
const privateRoutes = new Set([
  'list-sessions',
  'login-history',
  'export',
  'revoke-sessions',
  'revoke-session',
  'update-user',
  'change-password',
  'delete-user',
  'two-factor/enable',
  'two-factor/disable',
])
const json = (data: unknown, status = 200) =>
  Response.json(data, { status, headers: { 'Cache-Control': 'no-store' } })
const error = (message: string, status = 400) => json({ message, error: message }, status)
const limit = () => error('Too many requests. Wait a minute and try again.', 429)

async function handle(request: Request) {
  if (browserDemo) return error('Accounts unavailable.', 503)
  const url = new URL(request.url)
  const endpoint = url.pathname.slice('/api/auth/'.length)
  const host = request.headers.get('host')
  const origin = request.headers.get('origin')
  if (!origins.some((o) => new URL(o).host === host)) return error('Invalid host.', 403)
  const enabled =
    process.env.APP_MODE !== 'demo' && !!process.env.DATABASE_URL && !!process.env.BETTER_AUTH_SECRET
  const read = request.method === 'GET'
  if (hosted) {
    if (read && endpoint === 'config') return json({ github: true, enabled })
    if (read && endpoint === 'callback/github') return auth().handler(request)
    const allowed = read
      ? ['get-session', 'login-history', 'list-sessions', 'export']
      : ['sign-in/social', 'sign-out', 'revoke-session', 'revoke-sessions', 'update-user']
    if (!allowed.includes(endpoint)) return error('Unknown route.', 404)
  }
  if (read && endpoint === 'config') {
    const mailpit =
      (process.env.SMTP_HOST || '127.0.0.1') === '127.0.0.1' && (process.env.SMTP_PORT || '1025') === '1025'
    // This is a Playwright safety interlock. It never grants application access.
    const testMode =
      enabled &&
      host === '127.0.0.1:3002' &&
      process.env.TOOLGUARD_E2E === '1' &&
      mailpit &&
      process.env.SMTP_ALLOW_EXTERNAL === 'false' &&
      !google &&
      ['DATABASE_URL', 'GATEWAY_DATABASE_URL'].every((k) => {
        const db = new URL(process.env[k] ?? 'http://invalid')
        return (
          ['postgresql:', 'postgres:'].includes(db.protocol) &&
          db.hostname === '127.0.0.1' &&
          db.pathname === '/toolguard_test' &&
          !db.search
        )
      })
    return json({ google: google && enabled, enabled, mailpit, testMode })
  }
  if (!enabled) return error('Sign-in requires the full local server. Start npm run dev.', 503)
  if (read && endpoint === 'callback/google' && google) {
    const result = await auth().handler(request)
    const headers = new Headers(result.headers)
    headers.set('Cache-Control', 'private, no-store')
    if (result.ok || headers.get('location') === origins[0] + '/desk')
      headers.append('Set-Cookie', 'tg_sandbox=; Path=/; HttpOnly; SameSite=Strict; Max-Age=0')
    return new Response(result.body, { status: result.status, headers })
  }
  if (request.headers.get('sec-fetch-site') === 'cross-site') return error('Invalid origin.', 403)
  if (
    read
      ? !['list-sessions', 'login-history', 'export', 'get-session'].includes(endpoint)
      : !Object.hasOwn(post, endpoint)
  )
    return error('Unknown route.', 404)
  if (!read && (!origin || !origins.includes(origin) || new URL(origin).host !== host))
    return error('Invalid origin.', 403)
  if (!read && !request.headers.get('content-type')?.startsWith('application/json'))
    return error('JSON is required.', 415)
  if (Number(request.headers.get('content-length')) > 8192) return error('Request too large.', 413)
  const user = privateRoutes.has(endpoint) ? await currentUser(request.headers) : null
  if (privateRoutes.has(endpoint) && !user) return error('Sign in again.', 401)
  if (read) {
    if (endpoint === 'get-session') return json(await currentUser(request.headers))
    if (endpoint === 'login-history' && user)
      return json(
        (
          await db.execute(sql`
      select created_at as "createdAt",user_agent as "userAgent" from ${schema}login_history
      where user_id=${user.id} order by created_at desc limit 25`)
        ).rows,
      )
    if (endpoint === 'export' && user) {
      const consents = (
        await db.execute(
          sql`select kind,version,accepted_at from ${schema}user_consents where user_id=${user.id}`,
        )
      ).rows
      const history = (
        await db.execute(
          sql`select created_at,user_agent from ${schema}login_history where user_id=${user.id}`,
        )
      ).rows
      await db.execute(sql`insert into ${schema}data_export_requests(user_id) values(${user.id})`)
      return json({ user, consents, history })
    }
    if (endpoint === 'list-sessions' && user) {
      const sessions = await auth().api.listSessions({ headers: request.headers })
      return json(
        sessions.map(({ userAgent, createdAt, expiresAt, token }) => ({
          userAgent,
          createdAt,
          expiresAt,
          token: keyed('session-reference:' + token),
        })),
      )
    }
    return error('Unknown route.', 404)
  }
  const stream = request.body?.getReader()
  let raw = ''
  if (stream) {
    const decoder = new TextDecoder()
    let count = 0
    while (true) {
      const { done, value } = await stream.read()
      if (done) break
      count += value.byteLength
      if (count > 8192) {
        await stream.cancel()
        return error('Request too large.', 413)
      }
      raw += decoder.decode(value, { stream: true })
    }
    raw += decoder.decode()
  }
  let dataIn: unknown
  try {
    dataIn = JSON.parse(raw || '{}')
  } catch {
    return error('Expected a JSON object.')
  }
  const parsed = post[endpoint].safeParse(dataIn)
  if (!parsed.success)
    return error(
      'Check the required fields, code and consent choices. Use a password with 12–128 characters.',
    )
  const body = parsed.data as Record<string, unknown>
  const address = String(body.email || user?.id || 'anonymous')
  if (!(await checkRate('all', 'loopback', 180, 60))) return limit()
  if (!(await checkRate(endpoint, address, endpoint === 'sign-in/email' ? 6 : 15, 60))) return limit()
  if (
    ['sign-up/email', 'email-otp/send-verification-otp'].includes(endpoint) &&
    !(await checkRate('verify', address, 1, 60))
  )
    return limit()
  if (endpoint === 'email-otp/request-password-reset' && !(await checkRate('reset', address, 1, 60)))
    return limit()
  if (endpoint === 'sign-in/social' && !hosted && !google)
    return error('Google sign-in is not configured.', 503)

  if (endpoint === 'revoke-session') {
    const sessions = await auth().api.listSessions({ headers: request.headers })
    const item = sessions.find((x) => keyed('session-reference:' + x.token) === body.token)
    if (!item) return error('Session unavailable.', 404)
    body.token = item.token
  }
  const headers = new Headers(request.headers)
  headers.delete('content-length')
  const result = await auth().handler(
    new Request(request.url, { method: 'POST', headers, body: JSON.stringify(body) }),
  )
  const data = await result
    .clone()
    .json()
    .catch(() => null)
  if (!result.ok) {
    if (result.status === 429) return limit()
    if (endpoint === 'sign-in/email')
      return error('Check your email and password, and verify your address before signing in.', 401)
    if (endpoint.includes('otp') || endpoint.startsWith('two-factor/'))
      return error('Invalid or expired code, or incorrect password. Please try again.')
    return error(
      'The account request failed. Check your details and try again.',
      result.status >= 500 ? 503 : 400,
    )
  }
  if (hosted && endpoint === 'sign-in/social') {
    const github = new URL(data.url)
    const q = github.searchParams
    if (
      github.origin !== 'https://github.com' ||
      github.pathname !== '/login/oauth/authorize' ||
      q.get('redirect_uri') !== origins[0] + '/api/auth/callback/github' ||
      q.get('client_id') !== process.env.GITHUB_CLIENT_ID ||
      !q.get('state') ||
      q.get('code_challenge_method') !== 'S256' ||
      q.has('client_secret') ||
      q.get('scope')?.split(' ').sort().join(' ') !== 'read:user user:email'
    )
      return error('GitHub sign-in settings could not be verified.', 503)
  }
  if (endpoint === 'sign-in/social' && !hosted && !validLoginUrl(data?.url, origins[0]))
    return error('Google sign-in settings could not be verified.', 503)
  if (
    data?.token &&
    ['sign-in/email', 'two-factor/verify-totp', 'two-factor/verify-backup-code'].includes(endpoint)
  ) {
    await recordLogin(data.token, (headers.get('user-agent') || 'Unknown browser').slice(0, 240))
  }
  if (user && ['change-password', 'two-factor/disable'].includes(endpoint))
    await notice(user.email, 'security')
  const responseHeaders = new Headers(result.headers)
  responseHeaders.set('Cache-Control', 'no-store')
  responseHeaders.delete('content-length')
  if (data?.token) {
    delete data.token
    responseHeaders.append('Set-Cookie', 'tg_sandbox=; Path=/; HttpOnly; SameSite=Strict; Max-Age=0')
  }
  return new Response(JSON.stringify(data || { success: true }), { status: 200, headers: responseHeaders })
}
async function route(request: Request) {
  try {
    return await handle(request)
  } catch {
    return error(
      hosted
        ? 'Sign-in temporarily unavailable.'
        : 'Check the local database and email services, then try again.',
      503,
    )
  }
}
export { route as GET, route as POST }
