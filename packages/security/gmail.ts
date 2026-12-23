import { z } from 'zod'
import type { Actor, RequestRecord } from '../core/types'
import type { Proposal } from './adapters'
import { requireValid } from './contracts'
import { inspect, redact } from './inspect'

export const gmailScope = 'https://www.googleapis.com/auth/gmail.readonly'
const messages = 'https://gmail.googleapis.com/gmail/v1/users/me/messages'
const identifier = z.string().regex(/^[a-zA-Z0-9_-]{1,128}$/)
const excerpt = z.strictObject({
  id: identifier,
  labelIds: z.array(z.string().max(128)).max(128),
  snippet: z.string().min(1).max(1024),
})
const list = z.strictObject({
  messages: z
    .array(z.strictObject({ id: identifier }))
    .max(3)
    .optional(),
})

// One normalized preview format for both the local sample and the separately
// consented read-only provider. Only this short text reaches inspection.
export function gmailSnippet(payload: unknown, expectedId: string) {
  const p = excerpt.parse(payload)
  requireValid(
    p.id === expectedId &&
      p.labelIds.includes('INBOX') &&
      !p.labelIds.some((v) => ['TRASH', 'SPAM', 'DRAFT'].includes(v)),
    'Unexpected inbox item.',
    403,
  )
  return p.snippet.normalize('NFKC').replace(/[\u200B-\u200F\u202A-\u202E\u2060-\u206F\uFEFF]/g, '')
}

type Consent = {
  userId: string
  workspaceId: string
  scopes: readonly string[]
  expiresAt: number
  revoked: boolean
}
type Request = Readonly<{ method: 'GET'; url: string; redirect: 'error'; signal: AbortSignal }>
// This module has no network client or token storage. The runtime does not
// register a Gmail transport. Tests supply a private fixture transport only.
export type MailboxConnection = {
  consent: () => Readonly<Consent>
  get: (request: Request) => Promise<Response>
}
async function responseJson(response: Response) {
  if (
    response.status !== 200 ||
    response.redirected ||
    !response.body ||
    !/^application\/json(?:;|$)/i.test(response.headers.get('content-type') ?? '')
  )
    throw Error('Invalid Gmail response.')
  const reader = response.body.getReader()
  const decoder = new TextDecoder('utf-8', { fatal: true })
  let bytes = 0,
    result = ''
  try {
    for (;;) {
      const chunk = await reader.read()
      if (chunk.done) break
      bytes += chunk.value.byteLength
      if (bytes > 16384) throw Error('Preview limit exceeded.')
      result += decoder.decode(chunk.value, { stream: true })
    }
    return JSON.parse(result + decoder.decode()) as unknown
  } finally {
    await reader.cancel().catch(() => {})
  }
}
export async function readInboxPreviews(
  actor: Actor,
  decision: RequestRecord,
  scope: Proposal,
  connection?: MailboxConnection,
) {
  requireValid(
    connection &&
      !actor.demo &&
      scope.workspaceId === actor.workspaceId &&
      decision.userId === actor.id &&
      scope.userId === actor.id &&
      scope.agentId === decision.agentId &&
      decision.status === 'executing' &&
      decision.decision !== 'BLOCK' &&
      decision.tool === 'Gmail' &&
      decision.operation === scope.operation &&
      decision.resource === scope.resource &&
      !scope.recipient &&
      !scope.attachment &&
      !decision.recipient &&
      !decision.attachment &&
      ((scope.operation === 'list' && scope.resource === 'Inbox' && scope.count === 3) ||
        (['read', 'summarize'].includes(scope.operation) &&
          scope.resource === 'Inbox / Latest message' &&
          scope.count === 1)),
    'No approved read-only Gmail connection.',
    403,
  )
  const signal = AbortSignal.timeout(8000)
  const verify = () => {
    signal.throwIfAborted()
    const c = connection.consent()
    requireValid(
      !c.revoked &&
        Number.isFinite(c.expiresAt) &&
        c.expiresAt > Date.now() &&
        c.workspaceId === actor.workspaceId &&
        c.userId === actor.id &&
        c.scopes.length === 1 &&
        c.scopes[0] === gmailScope,
      'Gmail read-only consent required.',
      403,
    )
  }
  async function get(url: string) {
    verify()
    try {
      const response = await connection!.get(Object.freeze({ method: 'GET', url, redirect: 'error', signal }))
      const body = await responseJson(response)
      verify()
      return body
    } catch {
      throw Error('Gmail read unavailable. No content retained.')
    }
  }
  const query = new URLSearchParams({
    labelIds: 'INBOX',
    includeSpamTrash: 'false',
    maxResults: String(scope.count),
    fields: 'messages(id)',
  })
  const ids = (list.parse(await get(messages + '?' + query)).messages ?? []).map((m) => m.id)
  requireValid(ids.length <= scope.count && new Set(ids).size === ids.length, 'Unexpected inbox size.', 403)
  const previews = []
  for (const id of ids) {
    const payload = await get(messages + '/' + id + '?fields=id%2ClabelIds%2Csnippet')
    const text = gmailSnippet(payload, id)
    const findings = inspect(text, 'email', 'Inbox preview')
    previews.push({ text: findings.length ? 'Content withheld.' : redact(text), findings })
  }
  return previews
}
