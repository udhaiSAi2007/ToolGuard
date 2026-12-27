import { dispatch, validOrigin } from '../../../../session'
import { UploadError } from '../../../../../../packages/uploads/storage'
import { z } from 'zod'
import { localStream } from './local'

export const runtime = 'nodejs'
const headers = { 'Cache-Control': 'private, no-store' }
const error = (message: string, status = 400) => Response.json({ error: message }, { status, headers })
const replay = z.strictObject({ type: z.literal('regenerate'), chatId: z.uuid(), messageId: z.uuid() })
const safeNotices = new Set([
  'Sign in required',
  'Invalid command',
  'Invalid upload',
  'Select an existing agent.',
  'The selected agent is inactive.',
  'Conversation not found.',
  'Invalid or unsupported gateway command.',
  'Gateway unavailable. No operation was authorized.',
])

// Demo model turns are committed before the first byte. Cancelling the textual
// explanation must never undo, duplicate or authorize an operation.
export async function POST(request: Request) {
  if (!(await validOrigin(request))) return error('Reopen this workspace before sending a message.', 403)
  const size = Number(request.headers.get('content-length'))
  if (
    !Number.isSafeInteger(size) ||
    size < 1 ||
    size > 32_000 ||
    !request.headers.get('content-type')?.startsWith('application/json')
  )
    return error('Check message length and format.')
  const input = await request.json().catch(() => null)
  if (input && typeof input === 'object' && 'model' in input) {
    try {
      const generated = await localStream(request, input)
      if (generated) return generated
      // Explicit actions and documents are processed only by the policy engine.
      delete input.model
    } catch (e) {
      return error(
        e instanceof UploadError ? e.message : 'Unable to open the current workspace for AI chat.',
        503,
      )
    }
  }
  const regenerate = input?.type === 'regenerate'
  if (regenerate && !replay.safeParse(input).success) return error('Invalid saved response reference.')
  if (!regenerate && input?.type !== 'chat') return error('Unsupported chat action.')
  try {
    const state = await dispatch(request, regenerate ? { type: 'state' } : input)
    const chat = input.chatId ? state.chats.find((c) => c.id === input.chatId) : state.chats[0]
    const message = regenerate ? chat?.messages.find((m) => m.id === input.messageId) : chat?.messages.at(-1)
    if (!chat || !message || message.role !== 'assistant') return error('This reply is unavailable.', 404)
    if (regenerate && message.generation) return error('Regenerate this message with its original provider.')
    let response = message.text
    if (regenerate) {
      const notes = message.requestIds.flatMap((id) => {
        const r = state.requests.find((item) => item.id === id)
        return r ? ['- **' + r.tool + ' · ' + r.status + '** (' + r.risk + '/100) ' + r.reason] : []
      })
      response =
        message.text +
        '\n\n**Updated security summary**\n\n' +
        (notes.join('\n') || 'No associated tool requests.')
    }
    const encoder = new TextEncoder()
    const event = (value: unknown) => encoder.encode(JSON.stringify(value) + '\n')
    const parts = response.match(/[\s\S]{1,18}(?:\s|$)|[\s\S]{1,18}/gu) ?? []
    const interval = Math.min(48, Math.floor(2600 / Math.max(parts.length, 1)))
    let closed = false,
      index = 0
    const stream = new ReadableStream<Uint8Array>({
      start(controller) {
        controller.enqueue(event({ chatId: chat.id, messageId: message.id, state }))
      },
      async pull(controller) {
        if (closed || request.signal.aborted || index === parts.length) {
          controller.close()
          return
        }
        if (interval) await new Promise((resolve) => setTimeout(resolve, interval))
        if (!closed) controller.enqueue(event({ delta: parts[index++] }))
      },
      cancel() {
        closed = true
      },
    })
    return new Response(stream, {
      headers: {
        ...headers,
        'Content-Type': 'application/x-ndjson; charset=utf-8',
        'X-Accel-Buffering': 'no',
      },
    })
  } catch (cause) {
    if (cause instanceof UploadError || (cause instanceof Error && safeNotices.has(cause.message)))
      return error(cause.message, 422)
    return error('The gateway did not return a response. Check the audit log before retrying.', 503)
  }
}
