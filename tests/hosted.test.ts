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
it('credits the ToolGuard founder separately from the model and provider', () => {
  for (const brief of [true, false]) {
    const [system] = conversation([], 'Who created you?', brief)
    expect(system.role).toBe('system')
    expect(system.content).toContain('Udhai Sai founded ToolGuard')
    expect(system.content).toContain('OpenAI GPT-OSS 20B hosted by Groq')
  }
})
it('requests bounded text completions from the Groq model', async () => {
  const send = vi.fn(async (_url: string, _init: RequestInit) =>
    Response.json({
      choices: [{ message: { content: 'Test response' } }],
      usage: { prompt_tokens: 10, completion_tokens: 2 },
    }),
  )
  vi.stubGlobal('fetch', send)
  vi.stubEnv('GROQ_API_KEY', 'synthetic')
  const req = new Request('https://example.com')
  const reply = await gatewayReply([], 'Hello', false, false, req.signal)
  expect(reply).toMatchObject({ model: gatewayModel, answer: 'Test response', outputTokens: 2 })
  const [url, init] = send.mock.calls[0]
  expect(url).toBe('https://api.groq.com/openai/v1/chat/completions')
  expect(JSON.parse(String(init.body))).toEqual({
    model: 'openai/gpt-oss-20b',
    messages: conversation([], 'Hello', false),
    max_completion_tokens: 1024,
    reasoning_effort: 'low',
    include_reasoning: false,
  })
})
it('fails closed when Groq denies access and never falls back to another provider', async () => {
  const send = vi.fn(async () => new Response('', { status: 403 }))
  vi.stubGlobal('fetch', send)
  vi.stubEnv('GROQ_API_KEY', 'synthetic')
  const req = new Request('https://example.com')
  await expect(gatewayReply([], 'Hi', false, false, req.signal)).rejects.toThrow('Groq access')
  expect(send).toHaveBeenCalledTimes(1)
})
it('does not send prompts without a server key and masks pasted Groq keys', async () => {
  vi.stubEnv('GROQ_API_KEY', '')
  const send = vi.fn()
  vi.stubGlobal('fetch', send)
  await expect(gatewayReply([], 'Hello', false, false, new AbortController().signal)).rejects.toThrow('not configured')
  expect(send).not.toHaveBeenCalled()
  expect(conversation([], 'gsk_syntheticTestValue', false).at(-1)?.content).toBe('[redacted]')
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
