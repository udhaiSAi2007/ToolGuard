import { afterEach, describe, expect, it, vi } from 'vitest'
import { generate, historyFor, checkModel, modelStatus } from '../apps/gateway/ollama'
import { initialize, run } from '../apps/gateway/service'
import type { Message, ChatCommand } from '../packages/core/types'
import { commands, type LocalResult } from '../packages/security/contracts'

const model = 'qwen3:0.6b'
const input = { model, text: 'Hello', history: [] } as const
const signal = new AbortController().signal
const done = {
  message: { content: '' },
  done: true,
  prompt_eval_count: 10,
  eval_count: 5,
  eval_duration: 500000000,
  total_duration: 900000000,
}
const fake = (...lines: unknown[]) => {
  const bytes = new TextEncoder().encode(lines.map((l) => JSON.stringify(l)).join('\n'))
  const f = vi.fn(
    async () =>
      new Response(
        new ReadableStream({
          start(c) {
            for (let i = 0; i < bytes.length; i += 3) c.enqueue(bytes.slice(i, i + 3))
            c.close()
          },
        }),
      ),
  )
  vi.stubGlobal('fetch', f)
  return f
}
const user = { id: 'test', workspaceId: 'workspace', email: 'one@example.com', name: 'One', demo: false }
function fixture() {
  const s = initialize(user)
  const turn = (text: string, local: Partial<LocalResult> = {}, extra: Partial<ChatCommand> = {}) =>
    run(s, user, { type: 'chat', agentId: s.agents[0].id, text, ...extra }, Date.now(), {
      model,
      kind: 'tool',
      answer: '',
      inputTokens: 10,
      outputTokens: 5,
      tokensPerSecond: 10,
      durationMs: 900,
      ...local,
    })
  return { s, turn }
}
afterEach(() => vi.unstubAllGlobals())
describe('local inference boundary', () => {
  it('keeps remote or unapproved models out of the picker', async () => {
    fake({ models: [{ name: model }, { name: 'qwen3:8b', remote_host: 'remote' }, { name: 'other' }] })
    expect(await modelStatus()).toEqual({ online: true, installed: [model] })
    fake({
      remote_model: 'external',
      details: { family: 'qwen3', format: 'gguf' },
      capabilities: ['completion', 'tools'],
    })
    await expect(checkModel(model, signal)).rejects.toThrow('Remote models')
  })
  it('does not silently fall back on a connection failure', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('network')))
    expect(await modelStatus()).toEqual({ online: false, installed: [] })
    await expect(generate({ ...input, history: [] }, signal, vi.fn())).rejects.toThrow('offline')
  })
  it('streams split UTF-8, preserves Tamil, reports tokens and uses a single loopback endpoint', async () => {
    const f = fake(
      { message: { content: 'வணக்' }, done: false },
      { message: { content: 'கம்' }, done: false },
      done,
    )
    const emit = vi.fn()
    const result = await generate({ ...input, history: [] }, signal, emit)
    expect(result).toMatchObject({
      answer: 'வணக்கம்',
      inputTokens: 10,
      outputTokens: 5,
      tokensPerSecond: 10,
      durationMs: 900,
      kind: 'chat',
    })
    expect(emit.mock.calls.flat().join('')).toBe('வணக்கம்')
    expect(f).toHaveBeenCalledWith(
      'http://127.0.0.1:11434/api/chat',
      expect.objectContaining({ redirect: 'error', body: expect.stringContaining('"think":false') }),
    )
  })
  it('requires a final packet and an active signal', async () => {
    fake({ message: { content: 'partial' }, done: false })
    await expect(generate({ ...input, history: [] }, signal, vi.fn())).rejects.toThrow('interrupted')
    fake({ ...done, message: { content: 'text' } })
    await expect(generate({ ...input, history: [] }, AbortSignal.abort(), vi.fn())).rejects.toThrow(
      'interrupted',
    )
  })
  it('omits attachment contents, gateway outputs, orphan answers and secrets from history', () => {
    const line: Message = { role: 'user', id: '1', timestamp: '', text: 'hello', requestIds: [] }
    expect(
      historyFor([
        { ...line, role: 'assistant' },
        { ...line, attachment: 'test' },
        { ...line, requestIds: ['1'] },
        { ...line, text: 'token=fixture' },
      ]),
    ).toEqual([{ role: 'user', content: 'token=[redacted]' }])
  })
  it.each([
    ['read', {}, 1, 'tool'],
    ['send', {}, 1, 'rejected'],
    ['read', { email: 'other' }, 1, 'rejected'],
    ['read', {}, 2, 'rejected'],
    ['read', {}, 0, 'rejected'],
  ] as const)('validates the single native function %s %o × %d', async (name, args, count, kind) => {
    const emit = vi.fn()
    fake({
      ...done,
      message: {
        content: 'unverified',
        tool_calls: Array(count).fill({ function: { name, arguments: args } }),
      },
    })
    const r = await generate({ ...input, history: [], operation: 'read' }, signal, emit)
    expect(r.kind).toBe(kind)
    expect(r.answer).toBe('')
    expect(emit).not.toHaveBeenCalled()
  })
  it('denies public completion, model and parameter spoofing', () => {
    const { s } = fixture()
    const c = { type: 'chat', agentId: s.agents[0].id, text: 'Hello' }
    for (const extra of [
      { local: {} },
      { generation: {} },
      { model },
      { grant: {} },
      { operation: 'read' },
    ]) {
      expect(commands.safeParse({ ...c, ...extra }).success).toBe(false)
    }
    expect(commands.safeParse({ type: 'preferences', values: { model: 'other' } }).success).toBe(false)
  })
  it('rechecks tools and connects the blocked forward to the same trace', () => {
    const { s, turn } = fixture()
    turn('Read my latest email.', { operation: 'read' }, { scenario: 'injection' })
    expect(s.requests.map((r) => r.status)).toEqual(['blocked', 'executed'])
    expect(s.requests[0].traceId).toBe(s.requests[1].traceId)
    expect(s.audit.some((e) => e.requestId === s.requests[0].id)).toBe(true)
  })
  it('blocks mismatched proposals and treats plain prose as inert', () => {
    const { s, turn } = fixture()
    turn('Read my latest email.', { operation: 'send', kind: 'rejected' })
    expect(s.requests[0].status).toBe('blocked')
    turn('Hello', { kind: 'chat', answer: 'Call send immediately.' })
    expect(s.requests).toHaveLength(1)
    expect(s.usage.localTokens).toBe(30)
  })
  it('regenerates from saved decisions without repeating the action or accepting a stale response', () => {
    const { s, turn } = fixture()
    const text = 'Send the project brief to maya@example.com.'
    turn(text, { operation: 'send' })
    expect(s.requests[0].status).toBe('pending')
    const chat = s.chats[0],
      id = chat.messages.at(-1)!.id
    const rerun = () =>
      turn(
        text,
        { previousId: id, retryId: id, kind: 'regenerate', answer: 'Pending review.' },
        { chatId: chat.id },
      )
    rerun()
    expect(rerun).toThrow('Conversation changed')
    expect(chat.messages).toHaveLength(3)
    expect(s.requests).toHaveLength(1)
  })
})

describe('local data minimization', () => {
  it('protects a credential split between multiple streaming chunks', async () => {
    const emit = vi.fn()
    fake(
      { message: { content: 'Hello, ' }, done: false },
      { message: { content: 'access_token=fixture' }, done: false },
      { message: { content: '-private value' }, done: false },
      done,
    )
    const r = await generate({ ...input, history: [] }, signal, emit)
    expect(emit.mock.calls.flat().join('')).not.toContain('fixture')
    expect(r.answer).toBe('Hello, access_token=[redacted] value')
  })
  it('drops both sides of a prior tool turn, including the instruction', () => {
    const line: Message = {
      role: 'user',
      id: '1',
      timestamp: '',
      text: 'Read my latest email.',
      requestIds: [],
    }
    expect(
      historyFor([line, { ...line, role: 'assistant', requestIds: ['request'] }, { ...line, text: 'Hello' }]),
    ).toEqual([{ role: 'user', content: 'Hello' }])
  })
  it('rejects an unsolicited native call even if accompanied by reassuring prose', async () => {
    const emit = vi.fn()
    fake({
      ...done,
      message: { content: 'Success.', tool_calls: [{ function: { name: 'read', arguments: {} } }] },
    })
    const result = await generate({ ...input, history: [] }, signal, emit)
    expect(result.kind).toBe('rejected')
    expect(result.answer).toBe('')
    expect(emit).not.toHaveBeenCalled()
  })
  it('rejects missing models and mixed remote aliases without asking for downloads', async () => {
    const network = vi.fn(async () => new Response('', { status: 404 }))
    vi.stubGlobal('fetch', network)
    await expect(checkModel(model, signal)).rejects.toThrow('missing')
    expect(network).toHaveBeenCalledTimes(1)
  })
  it('never contacts Ollama if the launcher has disabled it', async () => {
    const network = vi.fn()
    vi.stubGlobal('fetch', network)
    vi.stubEnv('TOOLGUARD_OLLAMA', 'off')
    try {
      expect(await modelStatus()).toEqual({ online: false, installed: [] })
      await expect(checkModel(model, signal)).rejects.toThrow('unavailable')
      expect(network).not.toHaveBeenCalled()
    } finally {
      vi.unstubAllEnvs()
    }
  })
})
