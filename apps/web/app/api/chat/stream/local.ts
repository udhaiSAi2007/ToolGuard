import { z } from 'zod'
import { actor, dispatch } from '../../../../session'
import { prepare } from '../../../../../gateway/provider'
import { generate, checkModel, ModelError } from '../../../../../gateway/ollama'
import { hosted } from '../../../../mode'
import { gatewayReply } from './gateway'
import { localModels, gatewayModel } from '../../../../../../packages/core/models'
import type { ChatCommand } from '../../../../../../packages/core/types'
import { commands, type LocalResult } from '../../../../../../packages/security/contracts'
import { readUpload } from '../../../../../../packages/uploads/storage'

const replay = z.strictObject({ type: z.literal('regenerate'), chatId: z.uuid(), messageId: z.uuid() })
const headers = { 'Cache-Control': 'private, no-store', 'X-Accel-Buffering': 'no' }
const error = (message: string, status = 400) => Response.json({ error: message }, { status, headers })
const active = new Set<string>()

// Inference runs outside the database transaction. Commit once, after the last
// complete packet, using a fresh session and a fresh server-side permission check.
export async function localStream(req: Request, body: Record<string, unknown>) {
  const { model: choice, ...input } = body
  const selected = (hosted ? z.literal(gatewayModel) : z.enum(localModels)).safeParse(choice)
  if (!selected.success || 'upload' in input) return error('Select a supported model.')
  const model = selected.data
  const user = await actor(req)
  if (!user) return error('Sign in required', 401)
  if (active.has(user.workspaceId)) return error('An answer is already being generated. Please wait.', 429)
  const state = await dispatch(req, { type: 'state' })
  const chat = state.chats.find((c) => c.id === input.chatId)
  if (input.chatId !== undefined && !chat) return error('Conversation unavailable.', 404)
  const history = chat?.messages ?? []
  const previousId = history.at(-1)?.id
  let command: ChatCommand
  let retryId: string | undefined
  let context = history
  let prompt = ''
  let operation: string | undefined
  let security = false
  if (input.type === 'regenerate') {
    const retry = replay.safeParse(input)
    if (!retry.success || !chat) return error('Invalid saved reply.')
    const target = history.find((m) => m.id === retry.data.messageId)
    if (target?.generation?.model !== model || target.role !== 'assistant' || !target.agentId)
      return error('Regenerate this message with its original provider.')
    const at = history.findIndex((m) => m.id === (target.replyTo ?? target.id))
    const original = history[at - 1]
    if (original?.role !== 'user') return error('The original request is unavailable.')
    retryId = target.id
    context = history.slice(0, at - 1)
    const decisions = state.requests
      .filter((r) => target.requestIds.includes(r.id))
      .map((r) => r.tool + ' ' + r.operation + ' · ' + r.status + ' · ' + r.reason)
    prompt = decisions.length
      ? 'Explain these recorded decisions briefly. Do not execute an action. ' + decisions.join(' ')
      : original.text
    command = { type: 'chat', text: original.text, chatId: chat.id, agentId: target.agentId }
  } else {
    const { uploadId, ...base } = input
    const valid = commands.safeParse(base)
    if (!valid.success || valid.data.type !== 'chat') return error('Invalid chat request.')
    command = valid.data
    if (uploadId !== undefined) {
      if (typeof uploadId !== 'string') return error('Invalid attachment.')
      command.uploadId = uploadId
    }
    if (hosted && (command.uploadId || command.scenario || command.tool)) return null
    const upload = command.uploadId ? await readUpload(user.id, command.uploadId) : undefined
    const plan = prepare(user, { ...command, upload }, null)
    if (hosted && (typeof plan !== 'string' || plan.startsWith('Quoted text'))) return null
    if (typeof plan !== 'string') {
      security =
        !!plan.evidence.length || command.scenario === 'mismatch' || command.scenario === 'permission'
      operation = plan.grant.operation
    } else if (command.tool || command.scenario || command.uploadId) return error(plan)
    prompt = command.text
  }
  if (!state.agents.some((a) => a.id === command.agentId && a.status === 'active'))
    return error('Select an active agent.', 403)
  if (prompt.length > 1600) return error('Use a shorter message for AI chat (1,600 characters maximum).')
  if (hosted) {
    const { checkRate } = await import('../../../../auth')
    if (
      !(await checkRate('ai-minute', user.id, 5, 60)) ||
      !(await checkRate('ai-day', user.id, 30, 86400)) ||
      !(await checkRate('ai-burst', 'project', 8, 60)) ||
      !(await checkRate('ai-total', 'project', 95, 86400))
    )
      return error('Free AI chat limit reached. Please try later.', 429)
  }
  const abort = new AbortController()
  const signal = AbortSignal.any([req.signal, abort.signal, AbortSignal.timeout(150000)])
  if (active.has(user.workspaceId)) return error('An answer is already being generated. Please wait.', 429)
  if (!hosted && active.size >= 2) return error('Local inference is busy. Try again shortly.', 429)
  active.add(user.workspaceId)
  const encoder = new TextEncoder()
  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      const send = (v: unknown) => {
        if (!abort.signal.aborted && !req.signal.aborted)
          controller.enqueue(encoder.encode(JSON.stringify(v) + '\n'))
      }
      try {
        send({ generating: true, model })
        const canCall = model === gatewayModel || (await checkModel(model, signal))
        if (operation && !security && !canCall)
          throw new ModelError('The local model does not support function calls.')
        const local: LocalResult =
          model === gatewayModel
            ? await gatewayReply(
                context,
                prompt,
                state.preferences.response === 'brief',
                !!retryId,
                signal,
              )
            : security
              ? {
                  model,
                  kind: 'security',
                  answer: '',
                  inputTokens: 0,
                  outputTokens: 0,
                  durationMs: 0,
                  tokensPerSecond: 0,
                }
              : await generate(
                  {
                    model,
                    history: context,
                    text: prompt,
                    operation,
                    retry: !!retryId,
                    brief: state.preferences.response === 'brief',
                  },
                  signal,
                  (delta) => send({ delta }),
                )
        signal.throwIfAborted()
        const next = await dispatch(req, command, { user, local: { ...local, previousId, retryId } })
        const current = next.chats[0],
          message = current?.messages.at(-1)
        if (!message?.generation) throw new ModelError('No reply was saved. Check the audit log.')
        send({ state: next, chatId: current.id, messageId: message.id, complete: true })
      } catch (e) {
        send({
          error: signal.aborted
            ? 'Generation stopped or timed out.'
            : e instanceof ModelError
              ? e.message
              : 'Generation failed. Check the conversation and audit log before retrying.',
        })
      } finally {
        active.delete(user.workspaceId)
        if (!abort.signal.aborted) controller.close()
      }
    },
    cancel() {
      abort.abort()
    },
  })
  return new Response(stream, {
    headers: { ...headers, 'Content-Type': 'application/x-ndjson; charset=utf-8' },
  })
}
