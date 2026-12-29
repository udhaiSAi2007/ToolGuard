import type { Message } from '../../../../../../packages/core/types'
import { gatewayModel } from '../../../../../../packages/core/models'
import { redact } from '../../../../../../packages/security/inspect'
import type { LocalResult } from '../../../../../../packages/security/contracts'
import { ModelError } from '../../../../../gateway/ollama'

// Include only pairs that previously went through this text-only model.
// Never include attachment messages, simulator output or workspace metadata.
export function conversation(history: Message[], text: string, brief: boolean) {
  const pairs = history.flatMap((reply, i) => {
    const ask = history[i - 1]
    if (
      reply.role !== 'assistant' ||
      reply.generation?.model !== gatewayModel ||
      reply.generation.kind !== 'chat' ||
      reply.requestIds.length ||
      ask?.role !== 'user' ||
      ask.attachment ||
      reply.attachment
    )
      return []
    return [ask, reply].map((m) => ({ role: m.role, content: redact(m.text).slice(0, 800) }))
  })
  return [
    {
      role: 'system',
      content:
        'You are ToolGuard, a helpful chat assistant. You cannot access files or tools or perform actions. Never claim you executed anything.' +
        ' Udhai Sai founded ToolGuard and developed the ToolGuard AI assistant.' +
        ' For simple founder or creator questions give one sentence only in the language of the latest question, without translations.' +
        ' For Tanglish questions like "ToolGuard oda founder yaaru?" reply exactly "ToolGuard-oda founder Udhai Sai."' +
        ' For English questions like "Who created you?" reply "Udhai Sai, the founder of ToolGuard, created me."' +
        ' Keep this attribution specific to the app. The underlying model is OpenAI GPT-OSS 20B hosted by Groq.' +
        (brief ? ' Keep replies brief.' : ''),
    },
    ...pairs.slice(-6),
    { role: 'user', content: redact(text) },
  ]
}

export async function gatewayReply(
  history: Message[],
  text: string,
  brief: boolean,
  retry: boolean,
  signal: AbortSignal,
): Promise<LocalResult> {
  const token = process.env.GROQ_API_KEY?.trim()
  if (!token) throw new ModelError('Groq chat is not configured.')
  const start = Date.now()
  const res = await fetch('https://api.groq.com/openai/v1/chat/completions', {
    method: 'POST',
    signal,
    redirect: 'error',
    cache: 'no-store',
    headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      model: gatewayModel,
      messages: conversation(history, text, brief),
      max_completion_tokens: 1024,
      reasoning_effort: 'low',
      include_reasoning: false,
    }),
  })
  if (!res.ok)
    throw new ModelError(
      res.status === 429
        ? 'AI rate limit reached. Try again later.'
        : res.status === 401 || res.status === 403
          ? 'Groq access is unavailable. The project owner can check the API key.'
          : 'Groq is unavailable. Please try again later.',
    )
  const data = await res.json()
  const reply = data.choices?.[0]?.message
  if (
    typeof reply?.content !== 'string' ||
    !reply.content.trim() ||
    reply.tool_calls?.length ||
    reply.function_call
  )
    throw new ModelError('Groq did not return a text answer.')
  const durationMs = Math.max(1, Date.now() - start)
  const outputTokens = data.usage?.completion_tokens ?? 0
  return {
    kind: retry ? 'regenerate' : 'chat',
    model: gatewayModel,
    answer: reply.content.trim().slice(0, 8192),
    durationMs,
    inputTokens: data.usage?.prompt_tokens ?? 0,
    outputTokens,
    tokensPerSecond: Math.min(100000, (1000 * outputTokens) / durationMs),
  }
}
