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
        (brief ? ' Keep replies brief.' : ''),
    },
    ...pairs.slice(-6),
    { role: 'user', content: redact(text) },
  ]
}

export async function gatewayReply(
  req: Request,
  history: Message[],
  text: string,
  brief: boolean,
  retry: boolean,
  signal: AbortSignal,
): Promise<LocalResult> {
  const token = req.headers.get('x-vercel-oidc-token') || process.env.VERCEL_OIDC_TOKEN
  if (!token) throw new ModelError('AI Gateway authentication is unavailable.')
  const start = Date.now()
  const res = await fetch('https://ai-gateway.vercel.sh/v1/chat/completions', {
    method: 'POST',
    signal,
    redirect: 'error',
    cache: 'no-store',
    headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      model: gatewayModel,
      messages: conversation(history, text, brief),
      max_completion_tokens: 768,
    }),
  })
  if (!res.ok)
    throw new ModelError(
      res.status === 429
        ? 'AI rate limit reached. Try again later.'
        : res.status === 402 || res.status === 403
          ? 'Free AI credit is unavailable. The project owner can check Vercel AI Gateway.'
          : 'AI Gateway is unavailable. Please try again later.',
    )
  const data = await res.json()
  const reply = data.choices?.[0]?.message
  if (
    typeof reply?.content !== 'string' ||
    !reply.content.trim() ||
    reply.tool_calls?.length ||
    reply.function_call
  )
    throw new ModelError('AI Gateway did not return a text answer.')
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
