import { z } from 'zod'

type Env = Record<string, string | undefined>
const testOnly = (env: Env) => env.TOOLGUARD_E2E === '1' || env.NODE_ENV === 'test' || env.APP_MODE === 'demo'
export const identityScopes = ['openid', 'email', 'profile'] as const

export function googleLogin(env: Env) {
  const clientId = env.GOOGLE_CLIENT_ID?.trim(),
    clientSecret = env.GOOGLE_CLIENT_SECRET?.trim()
  if (testOnly(env) || !clientId || !clientSecret || !/^[\w-]+\.apps\.googleusercontent\.com$/.test(clientId))
    return
  return {
    clientId,
    clientSecret,
    disableImplicitSignUp: true,
    disableDefaultScope: true,
    scope: [...identityScopes],
    includeGrantedScopes: false,
    accessType: 'online' as const,
  }
}

// No credentials leave this server via the browser. Validate the generated
// authorization request before handing its public URL to the sign-in form.
export function validLoginUrl(value: unknown, origin: string) {
  if (typeof value !== 'string' || !URL.canParse(value)) return false
  const url = new URL(value),
    q = url.searchParams
  const single = (name: string) => (q.getAll(name).length === 1 ? q.get(name) : undefined)
  const scopes = single('scope')?.split(' ')
  return (
    url.origin === 'https://accounts.google.com' &&
    url.pathname === '/o/oauth2/v2/auth' &&
    !url.username &&
    !url.password &&
    !url.hash &&
    !!single('state') &&
    !!single('code_challenge') &&
    single('code_challenge_method') === 'S256' &&
    single('response_type') === 'code' &&
    single('redirect_uri') === origin + '/api/auth/callback/google' &&
    !q.has('client_secret') &&
    !q.has('include_granted_scopes') &&
    single('access_type') === 'online' &&
    !!scopes &&
    scopes.length === identityScopes.length &&
    identityScopes.every((s) => scopes.includes(s))
  )
}

export function delivery(env: Env) {
  const host = env.SMTP_HOST || '127.0.0.1',
    port = Number(env.SMTP_PORT || 1025)
  const local = host === '127.0.0.1' && port === 1025
  const from = env.SMTP_FROM || 'ToolGuard <no-reply@toolguard.test>'
  if (
    !local &&
    (testOnly(env) ||
      env.SMTP_ALLOW_EXTERNAL !== 'true' ||
      host !== 'smtp-relay.brevo.com' ||
      ![465, 587].includes(port) ||
      !env.SMTP_USER ||
      !env.SMTP_PASSWORD ||
      !z.email().safeParse(from).success ||
      /\.(?:test|invalid|example|localhost)$/i.test(from))
  )
    throw Error('External mail disabled')
  return {
    from,
    transport: {
      host,
      port,
      secure: !local && port === 465,
      requireTLS: !local,
      ignoreTLS: local,
      tls: local ? undefined : { rejectUnauthorized: true, minVersion: 'TLSv1.2' as const, servername: host },
      auth: local ? undefined : { user: env.SMTP_USER!, pass: env.SMTP_PASSWORD! },
      disableFileAccess: true,
      disableUrlAccess: true,
      connectionTimeout: 3000,
      greetingTimeout: 4000,
      socketTimeout: 6000,
    },
  }
}
