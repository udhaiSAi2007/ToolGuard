import type { Actor, ChatCommand, Command } from '../../packages/core/types'
import { previewPolicy } from '../../packages/security/preview'
import { initialize, publicView, run } from '../gateway/service'

// A simulation only. No account, transport, storage or server-side authority.
export function createDemo() {
  const id = crypto.randomUUID()
  const actor: Actor = { id, workspaceId: id, demo: true, name: 'Alex Morgan', email: 'alex@example.com' }
  const state = initialize(actor)

  function apply(command: Command) {
    if (command.type === 'chat' && (command.upload || command.uploadId))
      throw Error('File uploads require the local app.')
    // Match the wire format, including omission of undefined optional fields.
    run(state, actor, JSON.parse(JSON.stringify(command)))
    return structuredClone(publicView(state))
  }
  function reply(command: ChatCommand | { type: 'regenerate'; chatId: string; messageId: string }) {
    const snapshot = apply(command.type === 'chat' ? command : { type: 'state' })
    const chat = command.chatId ? snapshot.chats.find((c) => c.id === command.chatId) : snapshot.chats[0]
    const message =
      command.type === 'regenerate'
        ? chat?.messages.find((m) => m.id === command.messageId)
        : chat?.messages.at(-1)
    if (!chat || message?.role !== 'assistant') throw Error('This reply is unavailable.')
    return { chatId: chat.id, message, snapshot }
  }
  return {
    apply,
    reply,
    user: () => ({ ...actor }),
    preview: (policy: unknown) => previewPolicy(state, actor, policy),
  }
}

let current: ReturnType<typeof createDemo> | undefined
export function workspace() {
  if (typeof window === 'undefined') throw Error('A browser tab is required.')
  return (current ??= createDemo())
}
export function endDemo() {
  current = undefined
}
