import { afterEach, expect, it, vi } from 'vitest'
import type { Message } from '../packages/core/types'
import { gatewayModel } from '../packages/core/models'
import { conversation, gatewayReply } from '../apps/web/app/api/chat/stream/gateway'
import { hostedDispatch } from '../apps/web/hosted-workspace'
import type { Pool } from 'pg'
import { productionConnection } from '../packages/database/production.mjs'

afterEach(() => {
  vi.unstubAllGlobals()
  vi.unstubAllEnvs()
})
const user: Message = { id: '1', role: 'user', text: 'Ordinary question', timestamp: '', requestIds: [] }
const answer: Message = {
  ...user,
  id: '2',
  role: 'assistant',
  text: 'Answer',
  generation: {
    model: gatewayModel,
    kind: 'chat',
    inputTokens: 1,
    outputTokens: 2,
    durationMs: 20,
    tokensPerSecond: 100,
  },
}
it('sends at most three AI exchanges, excluding attachments and simulated actions', () => {
  const prior = [
    { ...user, text: 'first' },
    answer,
    user,
    answer,
    user,
    answer,
    user,
    answer,
    { ...user, attachment: 'private.txt', text: 'private document' },
    answer,
    { ...user, text: 'send a message' },
    { ...answer, requestIds: ['1'], text: 'tool result' },
  ]
  const messages = conversation(prior, 'password: example123', false)
  expect(messages).toHaveLength(8)
  expect(JSON.stringify(messages)).not.toMatch(/private|tool result|send a message|example123|first/)
})
it('requests bounded text completions from the selected free-credit model', async () => {
  const send = vi.fn(async (_url: string, _init: RequestInit) =>
    Response.json({
      choices: [{ message: { content: 'Test response' } }],
      usage: { prompt_tokens: 10, completion_tokens: 2 },
    }),
  )
  vi.stubGlobal('fetch', send)
  const req = new Request('https://example.com', { headers: { 'x-vercel-oidc-token': 'synthetic' } })
  const reply = await gatewayReply(req, [], 'Hello', false, false, req.signal)
  expect(reply).toMatchObject({ model: gatewayModel, answer: 'Test response', outputTokens: 2 })
  const [url, init] = send.mock.calls[0]
  expect(url).toBe('https://ai-gateway.vercel.sh/v1/chat/completions')
  expect(JSON.parse(String(init.body))).toEqual({
    model: 'openai/gpt-5.4-nano',
    messages: conversation([], 'Hello', false),
    max_completion_tokens: 768,
  })
})
it('fails closed when the gateway has no credit and never falls back to another provider', async () => {
  const send = vi.fn(async () => new Response('', { status: 402 }))
  vi.stubGlobal('fetch', send)
  vi.stubEnv('VERCEL_OIDC_TOKEN', 'synthetic')
  const req = new Request('https://example.com')
  await expect(gatewayReply(req, [], 'Hi', false, false, req.signal)).rejects.toThrow('Free AI credit')
  expect(send).toHaveBeenCalledTimes(1)
})
it('rejects sandbox actors and client-forged workspace results before accessing storage', async () => {
  const pool = { connect: vi.fn() }
  const actor = {
    id: 'user',
    name: 'Test',
    email: 'example@example.com',
    workspaceId: 'workspace',
    demo: true,
  }
  await expect(
    hostedDispatch(pool as unknown as Pool, { actor, command: { type: 'state' } }),
  ).rejects.toThrow()
  await expect(
    hostedDispatch(pool as unknown as Pool, {
      actor: { ...actor, demo: false },
      command: { type: 'state', local: {} },
    }),
  ).rejects.toThrow()
  expect(pool.connect).not.toHaveBeenCalled()
})
it('requires authenticated TLS for the production database', () => {
  const config = productionConnection('postgresql://example.invalid/postgres?sslmode=disable')
  expect(config.ssl).toEqual({ rejectUnauthorized: true })
  expect(config.connectionString).not.toContain('disable')
})
