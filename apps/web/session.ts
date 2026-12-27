import { createHmac, randomUUID, timingSafeEqual } from 'node:crypto'
import type { Actor, WorkspaceState } from '../../packages/core/types'
import { readUpload } from '../../packages/uploads/storage'
import type { LocalResult } from '../../packages/security/contracts'
import { hosted, browserDemo, productionOrigin } from './mode'
import { NextResponse } from 'next/server'

export async function validOrigin(r: Request) {
  const host = r.headers.get('host')
  if (browserDemo) return false
  if (hosted) return 'https://' + host === productionOrigin && r.headers.get('origin') === productionOrigin
  const allowed =
    process.env.TOOLGUARD_E2E === '1' ? ['127.0.0.1:3002'] : ['127.0.0.1:3000', 'localhost:3000']
  return allowed.includes(host ?? '') && r.headers.get('origin') === 'http://' + host
}
function sign(value: string) {
  const key = process.env.GATEWAY_SECRET
  if (!key || key.length < 32) throw Error('Gateway unavailable')
  return createHmac('sha256', key)
    .update('sandbox:' + value)
    .digest('base64url')
}
export function issue(reset = false) {
  const value = randomUUID() + '.' + (Date.now() + 8 * 3600000)
  const res = NextResponse.json({ ok: true })
  res.cookies.set('tg_sandbox', reset ? '' : value + '.' + sign(value), {
    path: '/',
    maxAge: reset ? 0 : 28800,
    httpOnly: true,
    sameSite: 'strict',
  })
  return res
}
export async function actor(
  r: Request,
): Promise<(Actor & { twoFactorEnabled?: boolean; image?: string | null }) | null> {
  const scope = r.headers.get('x-toolguard-context')
  if (browserDemo || (hosted && scope !== 'account')) return null
  const token = !hosted && r.headers.get('cookie')?.match(/(?:^|;\s*)tg_sandbox=([\w.-]+)/)?.[1]
  if (token && scope !== 'account') {
    const [id, exp, mac] = token.split('.')
    if (
      token.split('.').length === 3 &&
      /^[0-9a-f-]{36}$/.test(id) &&
      mac?.length === 43 &&
      Number(exp) > Date.now() &&
      timingSafeEqual(Buffer.from(mac), Buffer.from(sign(id + '.' + exp)))
    )
      return { id, workspaceId: id, demo: true, name: 'Alex Morgan', email: 'alex@example.com' }
  }
  if (scope === 'sandbox' || process.env.APP_MODE === 'demo') return null
  const user = await (await import('./auth')).currentUser(r.headers)
  return user ? { ...user, demo: false } : null
}
export async function dispatch(
  r: Request,
  command: unknown,
  generated?: { user: Actor; local: LocalResult },
): Promise<WorkspaceState> {
  if (!(await validOrigin(r))) throw Error('Invalid origin')
  const user = await actor(r)
  if (!user) throw Error('Sign in required')
  if (!command || typeof command !== 'object' || 'upload' in command) throw Error('Invalid command')
  if ('uploadId' in command) {
    if (typeof command.uploadId !== 'string') throw Error('Invalid upload')
    const { id, name, text } = await readUpload(user.id, command.uploadId)
    const safe = { ...command } as Record<string, unknown>
    delete safe.uploadId
    command = { ...safe, upload: { id, name, text } }
  }
  const { id, name, email, workspaceId, demo } = user
  if (
    generated &&
    (generated.user.id !== id ||
      generated.user.workspaceId !== workspaceId ||
      generated.user.demo !== demo ||
      r.signal.aborted)
  )
    throw Error('Session changed during generation.')
  if (hosted) {
    const { pool } = await import('./auth')
    const { hostedDispatch } = await import('./hosted-workspace')
    return hostedDispatch(pool, {
      actor: { id, name, email, workspaceId, demo },
      command,
      local: generated?.local,
    })
  }
  const result = await fetch(
    process.env.TOOLGUARD_E2E === '1' ? 'http://127.0.0.1:3102/' : 'http://127.0.0.1:3101/',
    {
      method: 'POST',
      body: JSON.stringify({
        actor: { id, name, email, workspaceId, demo },
        command,
        local: generated?.local,
      }),
      headers: { Authorization: 'Bearer ' + process.env.GATEWAY_SECRET, 'Content-Type': 'application/json' },
      signal: AbortSignal.timeout(12000),
      cache: 'no-store',
    },
  )
  const payload = await result.json()
  if (!result.ok) throw new Error(payload.error || 'Action unavailable')
  if (
    !demo &&
    command &&
    typeof command === 'object' &&
    'type' in command &&
    command.type === 'chat' &&
    payload.preferences.emails === true
  ) {
    const state: WorkspaceState = payload
    const ids = state.chats[0]?.messages.at(-1)?.requestIds ?? []
    const request = state.requests.find((r) => ids.includes(r.id) && r.decision !== 'ALLOW')
    const enabled =
      request?.status === 'pending'
        ? state.preferences.approvals
        : request?.level === 'CRITICAL'
          ? state.preferences.critical
          : state.preferences.alerts
    if (request && enabled !== false) {
      const { notice } = await import('./auth-mail')
      await notice(email, request.status === 'pending' ? 'approval' : 'blocked')
    }
  }
  return payload
}
