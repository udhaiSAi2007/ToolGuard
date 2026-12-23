import { createServer, type IncomingMessage } from 'node:http'
import { timingSafeEqual } from 'node:crypto'
import type { Actor, Command, WorkspaceState } from '../../packages/core/types'
import { envelope, Refusal, requireValid, type LocalResult } from '../../packages/security/contracts'
import { initialize, publicView, run, type PrivateState } from './service'

interface Result {
  state?: WorkspaceState
  error?: string
  status: number
}
type Sandbox = { state: PrivateState; touched: number }
function apply(state: PrivateState, actor: Actor, command: Command, local?: LocalResult): Result {
  try {
    run(state, actor, command, Date.now(), local)
    return { status: 200, state: publicView(state) }
  } catch (error) {
    // Expiration and cancellation still commit when the action is denied.
    if (error instanceof Refusal) return { status: error.status, error: error.message }
    throw error
  }
}
async function body(req: IncomingMessage): Promise<unknown> {
  const chunks: Buffer[] = []
  let bytes = 0
  for await (const chunk of req) {
    bytes += chunk.length
    requireValid(bytes <= 1_300_000, 'Request too large.', 413)
    chunks.push(chunk)
  }
  try {
    return JSON.parse(Buffer.concat(chunks).toString('utf8'))
  } catch {
    throw new Refusal('Invalid request body.')
  }
}

export function gateway(secret: string, mode: string) {
  requireValid(secret.length >= 32, 'Set a private gateway secret with at least 32 characters.')
  const auth = Buffer.from('Bearer ' + secret)
  const sandboxes = new Map<string, Sandbox>()

  async function dispatch(a: Actor, c: Command, local?: LocalResult): Promise<Result> {
    if (!a.demo) {
      requireValid(mode === 'development', 'Only local sandbox actors are supported in this mode.', 403)
      const { transact } = await import('../../packages/database/store')
      return transact(
        a.workspaceId,
        a.id,
        () => initialize(a),
        (s) => apply(s, a, c, local),
      )
    }
    const now = Date.now()
    for (const [key, value] of sandboxes) if (value.touched < now - 8 * 3600_000) sandboxes.delete(key)
    const key = JSON.stringify([a.workspaceId, a.id])
    const current = sandboxes.get(key)
    if (!current && sandboxes.size >= 64) {
      // The local demo has bounded memory. Discard the least recently used session.
      const oldest = Array.from(sandboxes).sort((a, b) => a[1].touched - b[1].touched)[0]
      sandboxes.delete(oldest[0])
    }
    // No await between read, authorization, simulation and commit.
    const state = current
      ? c.type === 'state'
        ? current.state
        : structuredClone(current.state)
      : initialize(a, now)
    const result = apply(state, a, c, local)
    if (c.type !== 'state')
      requireValid(JSON.stringify(state).length <= 4_000_000, 'Sandbox full. Start a new demo session.', 413)
    sandboxes.set(key, { state, touched: now })
    return result
  }

  const app = createServer(async (req, res) => {
    function send(status: number, payload: unknown) {
      res.writeHead(status, {
        'Content-Type': 'application/json; charset=utf-8',
        'Cache-Control': 'no-store',
        'X-Content-Type-Options': 'nosniff',
      })
      res.end(JSON.stringify(payload))
    }
    try {
      if (req.method === 'GET' && req.url === '/health') return send(200, { ok: true })
      const supplied = Buffer.from(req.headers.authorization ?? '')
      requireValid(
        !req.headers.origin && supplied.length === auth.length && timingSafeEqual(auth, supplied),
        'Unauthorized.',
        401,
      )
      requireValid(req.method === 'POST' && req.url === '/', 'Unknown endpoint.', 404)
      requireValid(req.headers['content-type']?.split(';')[0] === 'application/json', 'Expected JSON.', 415)
      const parsed = envelope.safeParse(await body(req))
      requireValid(parsed.success, 'Invalid or unsupported gateway command.')
      const { actor, command, local } = parsed.data
      const result = await dispatch(actor, command, local)
      send(result.status, result.state ?? { error: result.error })
    } catch (err) {
      if (err instanceof Refusal) return send(err.status, { error: err.message })
      // Never print commands, connection strings, stack traces or raw database errors.
      console.error(
        JSON.stringify({ service: 'gateway', event: 'transaction_failed', at: new Date().toISOString() }),
      )
      send(503, { error: 'Gateway unavailable. No operation was authorized.' })
    }
  })
  app.headersTimeout = 10_000
  app.requestTimeout = 15_000
  app.maxConnections = 128
  return app
}
