import { betterAuth } from 'better-auth'
import { emailOTP, twoFactor } from 'better-auth/plugins'
import { drizzle } from 'drizzle-orm/node-postgres'
import { sql } from 'drizzle-orm'
import { PostgresDialect } from 'kysely'
import { hosted, productionOrigin, browserDemo } from './mode'
import { productionConnection } from '../../packages/database/production.mjs'
import pg from 'pg'
import { createHmac } from 'node:crypto'
import { clearUploads } from '../../packages/uploads/storage'
import { googleLogin } from './account-providers'
import { notice, sendMail } from './auth-mail'

const url = hosted ? productionOrigin : process.env.BETTER_AUTH_URL || 'http://127.0.0.1:3000'
const secret = process.env.BETTER_AUTH_SECRET
export const origins = [url, ...(url === 'http://127.0.0.1:3000' ? ['http://localhost:3000'] : [])]
const identity = googleLogin(process.env)
export const google = !!identity
export const schema = sql.raw(hosted ? 'toolguard.' : '')
export const pool = new pg.Pool({
  ...(hosted
    ? productionConnection(process.env.DATABASE_URL!)
    : { connectionString: process.env.DATABASE_URL, connectionTimeoutMillis: 3000 }),
  max: 6,

  allowExitOnIdle: true,
})
export const db = drizzle(pool)
export function keyed(value: string) {
  if (!secret || secret.length < 32) throw Error('Authentication is not configured')
  return createHmac('sha256', secret).update(value).digest('base64url')
}
function configure() {
  if (
    browserDemo ||
    !secret ||
    secret.length < 32 ||
    !process.env.DATABASE_URL ||
    process.env.APP_MODE === 'demo'
  )
    throw Error('Authentication is not configured')
  return betterAuth({
    appName: 'ToolGuard',
    baseURL: url,
    secret,
    database: hosted
      ? { dialect: new PostgresDialect({ pool }), type: 'postgres', schemaName: 'toolguard' }
      : pool,
    ...(hosted ? { onAPIError: { errorURL: productionOrigin + '/login' } } : {}),
    logger: { disabled: true },
    trustedOrigins: origins,
    advanced: {
      cookiePrefix: 'toolguard',
      useSecureCookies: url.startsWith('https:'),
      defaultCookieAttributes: { httpOnly: true, sameSite: 'lax' },
      ipAddress: { disableIpTracking: true },
    },
    session: { expiresIn: 7 * 86400, updateAge: 86400, freshAge: 600, cookieCache: { enabled: false } },
    emailAndPassword: {
      enabled: !hosted,
      requireEmailVerification: true,
      autoSignIn: false,
      minPasswordLength: 12,
      maxPasswordLength: 128,
      revokeSessionsOnPasswordReset: true,
      onPasswordReset: async ({ user }) => notice(user.email, 'security'),
    },
    emailVerification: {
      sendOnSignUp: true,
      sendOnSignIn: false,
      autoSignInAfterVerification: false,
      afterEmailVerification: async (user) => notice(user.email, 'welcome'),
    },
    user: {
      deleteUser: {
        enabled: true,
        beforeDelete: async (user) => clearUploads(user.id),
        afterDelete: async (user) => notice(user.email, 'deleted'),
      },
    },
    account: { encryptOAuthTokens: true },
    socialProviders: hosted
      ? {
          github: {
            clientId: process.env.GITHUB_CLIENT_ID!,
            clientSecret: process.env.GITHUB_CLIENT_SECRET!,
            disableImplicitSignUp: true,
          },
        }
      : identity
        ? { google: identity }
        : {},
    // A database-backed keyed limiter at the route boundary also covers local requests without IP headers.
    rateLimit: { enabled: true, storage: 'database', window: 60, max: 120 },
    plugins: [
      emailOTP({
        otpLength: 6,
        expiresIn: 300,
        allowedAttempts: 5,
        storeOTP: { hash: async (otp) => keyed('otp:' + otp) },
        overrideDefaultEmailVerification: true,
        disableSignUp: true,
        rateLimit: { window: 60, max: 15 },
        sendVerificationOTP: async ({ email, type, otp }) => {
          if (type === 'email-verification' || type === 'forget-password')
            await sendMail(email, type === 'email-verification' ? 'verify' : 'reset', otp)
        },
      }),
      twoFactor({ issuer: 'ToolGuard', twoFactorCookieMaxAge: 300 }),
    ],
  })
}
let instance: ReturnType<typeof configure> | undefined
export function auth() {
  return (instance ??= configure())
}

export async function currentUser(headers: Headers) {
  if (browserDemo || process.env.APP_MODE === 'demo' || !headers.get('cookie')) return null
  const result = await auth().api.getSession({ headers, query: { disableCookieCache: true } })
  if (!result?.user.emailVerified) return null
  const { id, name, email, image, twoFactorEnabled } = result.user
  const member = await db.execute<{ workspace_id: string }>(sql`
    select m.workspace_id from ${schema}workspace_members m join ${schema}"user" u on u.id=m.user_id
    where m.user_id=${id} and m.role_name='owner' and u.account_status='active' and u."emailVerified"
  `)
  const workspaceId = member.rows[0]?.workspace_id
  return workspaceId ? { id, name, email, workspaceId, image, twoFactorEnabled: !!twoFactorEnabled } : null
}

export async function checkRate(category: string, principal: string, limit: number, seconds: number) {
  const key = keyed(category + ':' + principal)
  const result = await db.execute<{ hits: number }>(sql`
    insert into ${schema}rate_windows as w(key,hits,expires_at) values(${key},1,now()+make_interval(secs=>${seconds}))
    on conflict(key) do update set hits=case when w.expires_at<=now() then 1 else w.hits+1 end,
    expires_at=case when w.expires_at<=now() then excluded.expires_at else w.expires_at end returning hits
  `)
  if (Math.random() < 0.04)
    await db.execute(sql`delete from ${schema}rate_windows where expires_at<now()-interval '1 day'`)
  return result.rows[0].hits <= limit
}

export async function recordLogin(token: string, agent: string) {
  const result = await db.execute<{ id: string; email: string; different: boolean }>(sql`
    select u.id,u.email,exists(select 1 from login_history l where l.user_id=u.id)
      and not exists(select 1 from login_history l where l.user_id=u.id and l.user_agent=${agent}) as different
    from "session" s join "user" u on u.id=s."userId" where s.token=${token}
      and s."expiresAt">now() and u."emailVerified" and u.account_status='active'
  `)
  const user = result.rows[0]
  if (!user) return
  await db.execute(sql`insert into login_history(user_id,user_agent) values(${user.id},${agent})`)
  await notice(user.email, user.different ? 'suspicious' : 'login')
}
