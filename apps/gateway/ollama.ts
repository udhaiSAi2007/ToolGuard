import { z } from 'zod'
import { localModels, type LocalModel, type ModelStatus } from '../../packages/core/models'
import type { Message } from '../../packages/core/types'
import { inspect, redact } from '../../packages/security/inspect'
import type { LocalResult } from '../../packages/security/contracts'
const base = 'http://127.0.0.1:11434/api/'
const schema = z.enum(localModels)
export class ModelError extends Error {}
async function api(route: 'tags' | 'show' | 'chat', signal: AbortSignal, payload?: unknown) {
  if (process.env.TOOLGUARD_OLLAMA === 'off')
    throw new ModelError('Local Ollama is unavailable. Start the project runtime and restart ToolGuard.')
  const res = await fetch(base + route, {
    method: payload ? 'POST' : 'GET',
    headers: { 'Content-Type': 'application/json' },
    body: payload ? JSON.stringify(payload) : undefined,
    cache: 'no-store',
    redirect: 'error',
    signal,
  }).catch(() => {
    throw new ModelError(
      signal.aborted
        ? 'Generation timed out or stopped.'
        : 'Ollama is offline. Start the local service and retry.',
    )
  })
  if (!res.ok)
    throw new ModelError(
      res.status === 404
        ? 'The selected local model is missing.'
        : 'Ollama could not run the model. Check available memory and retry.',
    )
  return res
}
export async function modelStatus(): Promise<ModelStatus> {
  try {
    const { models } = await (await api('tags', AbortSignal.timeout(4000))).json()
    const installed = localModels.filter((name) =>
      models.some(
        (m: { name: string; remote_host?: string; remote_model?: string }) =>
          m.name === name && !m.remote_host && !m.remote_model,
      ),
    )
    return { online: true, installed }
  } catch {
    return { online: false, installed: [] }
  }
}
export async function checkModel(model: LocalModel, signal: AbortSignal) {
  schema.parse(model)
  const info = await (
    await api('show', AbortSignal.any([signal, AbortSignal.timeout(8000)]), { model })
  ).json()
  if (
    info.remote_host ||
    info.remote_model ||
    info.details?.family !== 'qwen3' ||
    info.details?.format !== 'gguf' ||
    !info.capabilities?.includes('completion')
  )
    throw new ModelError('Choose an installed local Qwen3 model. Remote models are disabled.')
  return info.capabilities.includes('tools') as boolean
}
export function historyFor(messages: Message[]) {
  const context: { role: Message['role']; content: string }[] = []
  let left = 1600
  const recent = messages.slice(-8)
  let omitUser = false
  for (const m of recent.reverse()) {
    if (
      m.role === 'assistant' &&
      (m.requestIds.length || ['security', 'rejected'].includes(m.generation?.kind ?? ''))
    ) {
      omitUser = true
      continue
    }
    if (m.role === 'user' && omitUser) {
      omitUser = false
      continue
    }
    if (m.requestIds.length || m.attachment || inspect(m.text, 'history', 'Prior message').length) continue
    const content = redact(m.text).slice(0, 600)
    if (content.length > left) break
    left -= content.length
    context.unshift({ role: m.role, content })
  }
  while (context[0]?.role === 'assistant') context.shift()
  return context
}
const metric = z.number().finite().min(0).optional()
const packet = z.object({
  message: z.object({ content: z.string(), tool_calls: z.array(z.unknown()).optional() }),
  done: z.boolean(),
  eval_count: metric,
  prompt_eval_count: metric,
  total_duration: metric,
  eval_duration: metric,
})
const nativeCall = z.strictObject({
  function: z.strictObject({
    name: z.string().min(1).max(64),
    arguments: z.strictObject({}),
    index: z.number().optional(),
  }),
  id: z.string().optional(),
  type: z.literal('function').optional(),
})
export type ModelInput = {
  model: LocalModel
  text: string
  history: Message[]
  operation?: string
  retry?: boolean
  brief?: boolean
}
export async function generate(
  input: ModelInput,
  signal: AbortSignal,
  emit: (s: string) => void,
): Promise<LocalResult> {
  const model = schema.parse(input.model),
    op = input.operation,
    text = redact(input.text)
  const tamil = /[\u0b80-\u0bff]/.test(text)
  const instructions = op
    ? 'Use the provided function exactly once for the request. It accepts no arguments. Do not answer in prose.'
    : 'You are a local assistant. Answer briefly and accurately. You have no direct tool access. Never claim an action was performed or approved. ' +
      (tamil
        ? 'Reply in simple natural Tamil script. Use வணக்கம் for hello. தமிழில் மட்டும் பதிலளிக்கவும்.'
        : 'Answer in the language of the user.')
  const messages = [
    { role: 'system', content: instructions },
    ...(op ? [] : historyFor(input.history)),
    { role: 'user', content: text },
  ]
  const tools = op
    ? [
        {
          type: 'function',
          function: {
            name: op,
            description:
              'Propose this operation for the preselected target. All parameters are already supplied by ToolGuard.',
            parameters: { type: 'object', properties: {}, additionalProperties: false },
          },
        },
      ]
    : undefined
  const response = await api('chat', signal, {
    model,
    stream: true,
    think: false,
    keep_alive: '60s',
    messages,
    tools,
    options: {
      num_ctx: 1536,
      num_predict: op ? 72 : input.brief ? 72 : 160,
      num_thread: 3,
      temperature: op ? 0 : input.retry ? 0.55 : 0.25,
    },
  })
  if (!response.body) throw new ModelError('Ollama returned no response.')
  const reader = response.body.pipeThrough(new TextDecoderStream()).getReader()
  let answer = '',
    line = ''
  const calls: unknown[] = []
  let result: LocalResult | undefined
  let visible = '',
    received = 0
  // Keep incomplete tokens private. A credential may be split across packets.
  // Once a sensitive pattern appears, wait for the fully redacted final answer.
  const flush = (final = false) => {
    const clean = redact(answer)
    if (
      !final &&
      (clean !== answer ||
        /-----BEGIN|\b(?:authorization|bearer|basic|password|cookie|secret|token|key|otp|credentials?)\b/i.test(
          answer,
        ))
    )
      return
    const safe = final ? clean : clean.replace(/\S+$/u, '')
    if (safe.startsWith(visible) && safe.length > visible.length) {
      emit(safe.slice(visible.length))
      visible = safe
    }
  }
  try {
    while (!result) {
      const part = await reader.read()
      if (signal.aborted) throw new ModelError('Generation interrupted. No response was saved.')
      received += part.value?.length ?? 0
      if (received > 262144) throw new ModelError('Local response limit reached.')
      if (part.done && !line) break
      const lines = (line + (part.value ?? '') + (part.done ? '\n' : '')).split('\n')
      line = lines.pop() ?? ''
      if (line.length > 65536) throw Error()
      for (const raw of lines) {
        if (!raw.trim()) continue
        if (result || raw.length > 65536) throw Error()
        const d = packet.parse(JSON.parse(raw))
        if (d.message.tool_calls) calls.push(...d.message.tool_calls)
        if (calls.length > 8) throw Error()
        if (!op && !calls.length && d.message.content) {
          answer += d.message.content
          if (answer.length > 8000) throw Error()
          flush()
        }
        if (d.done) {
          const call = calls.length === 1 ? nativeCall.safeParse(calls[0]) : null
          const operation = call?.success ? call.data.function.name : undefined
          if (!op && !calls.length && !answer.trim()) throw Error()
          result = {
            model,
            operation,
            answer: op || calls.length ? '' : redact(answer.trim()),
            kind:
              op || calls.length
                ? op && operation === op
                  ? 'tool'
                  : 'rejected'
                : input.retry
                  ? 'regenerate'
                  : 'chat',
            inputTokens: d.prompt_eval_count ?? 0,
            outputTokens: d.eval_count ?? 0,
            durationMs: Math.round((d.total_duration ?? 0) / 1e6),
            tokensPerSecond: d.eval_duration
              ? Math.round(((d.eval_count ?? 0) * 1e10) / d.eval_duration) / 10
              : 0,
          }
        }
      }
      if (part.done) break
    }
  } finally {
    await reader.cancel().catch(() => {})
  }
  if (!result || signal.aborted) throw new ModelError('Generation interrupted. No response was saved.')
  if (!calls.length && !op) flush(true)
  return result
}
