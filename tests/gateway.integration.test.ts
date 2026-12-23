import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { randomUUID } from 'node:crypto'
import { gateway } from '../apps/gateway/server'
import type { Actor, WorkspaceState } from '../packages/core/types'

const secret = randomUUID()
const server = gateway(secret, 'demo')
const actor: Actor = {
  id: 'synthetic-owner',
  workspaceId: 'synthetic-workspace',
  name: 'Owner',
  email: 'demo@example.com',
  demo: true,
}
let url = ''
beforeAll(async () => {
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve))
  const addr = server.address()
  if (!addr || typeof addr === 'string') throw Error('Expected a loopback address')
  url = 'http://127.0.0.1:' + addr.port
})
afterAll(async () => {
  server.closeAllConnections()
  await new Promise<void>((resolve) => server.close(() => resolve()))
})
const call = (command: unknown, a = actor, key: string = secret, headers: Record<string, string> = {}) =>
  fetch(url, {
    method: 'POST',
    headers: { authorization: 'Bearer ' + key, 'content-type': 'application/json', ...headers },
    body: JSON.stringify({ actor: a, command }),
  })
async function state(a = actor): Promise<WorkspaceState> {
  const response = await call({ type: 'state' }, a)
  expect(response.status).toBe(200)
  return response.json() as Promise<WorkspaceState>
}
describe('gateway loopback boundary', () => {
  it('serves only a public health response and refuses unknown callers', async () => {
    expect((await fetch(url + '/health')).status).toBe(200)
    expect((await call({ type: 'state' }, actor, 'invalid')).status).toBe(401)
    expect((await call({ type: 'state' }, actor, secret, { Origin: 'http://127.0.0.1:3000' })).status).toBe(401)
    expect((await call({ type: 'state' }, { ...actor, demo: false })).status).toBe(403)
  })
  it('rejects unsupported commands and extra fields even when authenticated', async () => {
    for (const c of [
      { type: 'execute' },
      { type: 'state', userId: 'other' },
      { type: 'approve', id: randomUUID(), payload: {} },
      { type: 'setTool', tool: 'Unknown', enabled: true },
    ]) {
      expect((await call(c)).status).toBe(400)
    }
  })
  it('isolates demo owners and workspaces and does not expose authorization tickets', async () => {
    const s = await state()
    expect(s).not.toHaveProperty('tickets')
    expect(s).not.toHaveProperty('receipts')
    const id = s.requests[0].id
    for (const other of [
      { ...actor, id: 'second' },
      { ...actor, workspaceId: 'second' },
    ]) {
      expect((await state(other)).requests.find((r) => r.id === id)).toBeUndefined()
      expect((await call({ type: 'approve', id }, other)).status).toBe(404)
    }
  })
  it('serializes competing reviewers and emits one execution event', async () => {
    const s = await state()
    const id = s.requests.find((r) => r.status === 'pending')!.id
    const results = await Promise.all(Array.from({ length: 6 }, () => call({ type: 'approve', id })))
    expect(results.filter((r) => r.status === 200)).toHaveLength(1)
    expect(results.filter((r) => r.status === 409)).toHaveLength(5)
    const updated = await state()
    expect(updated.requests.find((r) => r.id === id)?.status).toBe('executed')
    expect(updated.audit.filter((e) => e.requestId === id && e.event === 'Execution completed')).toHaveLength(1)
  })
  it('rechecks tool grants, then isolates chat and history lifecycle', async () => {
    const a = { ...actor, id: 'restricted' }
    const s = await state(a)
    const id = s.requests[0].id
    expect((await call({ type: 'setTool', tool: 'Gmail', enabled: false }, a)).ok).toBe(true)
    expect((await call({ type: 'approve', id }, a)).status).toBe(409)
    const chat = { type: 'chat', text: 'Read my latest email and summarize it.', agentId: s.agents[0].id }
    expect((await call(chat, a)).ok).toBe(true)
    const updated = await state(a)
    expect(updated.requests[0].status).toBe('blocked')
    expect(updated.chats[0].messages).toHaveLength(2)
    expect((await state()).chats).toHaveLength(0)
    expect((await call({ type: 'clearChats' }, a)).ok).toBe(true)
    expect((await state(a)).chats).toHaveLength(0)
  })
})
