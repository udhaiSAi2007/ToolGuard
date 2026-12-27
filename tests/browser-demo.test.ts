import { describe, expect, it } from 'vitest'
import { createHash } from 'node:crypto'
import { createDemo } from '../apps/web/browser-demo'
import { sha256Hex } from '../apps/gateway/digest'

describe('browser simulation', () => {
  it('keeps requests, approvals and history isolated from other tabs', () => {
    const demo = createDemo()
    const start = demo.apply({ type: 'state' })
    expect(start).not.toHaveProperty('tickets')
    const turn = demo.reply({
      type: 'chat',
      agentId: start.agents[0].id,
      text: 'Send the project brief to maya@example.com.',
      scenario: 'approval',
      uploadId: undefined,
    })
    const [id] = turn.message.requestIds
    expect(turn.snapshot.requests.find((r) => r.id === id)?.status).toBe('pending')
    const approved = demo.apply({ type: 'approve', id })
    expect(approved.requests.find((r) => r.id === id)?.status).toBe('executed')
    expect(() => demo.apply({ type: 'approve', id })).toThrow()
    const again = demo.reply({ type: 'regenerate', chatId: turn.chatId, messageId: turn.message.id })
    expect(again.snapshot.requests).toEqual(approved.requests)
    expect(again.snapshot.audit).toEqual(approved.audit)
    const fresh = createDemo().apply({ type: 'state' })
    expect(fresh.chats.some((c) => c.id === turn.chatId)).toBe(false)
    expect(fresh.requests.some((r) => r.id === id)).toBe(false)
  })

  it('rejects uploads and preserves the simulated injection block', () => {
    const demo = createDemo()
    const agentId = demo.apply({ type: 'state' }).agents[0].id
    const command = { type: 'chat', agentId, text: 'Read the latest email' } as const
    expect(() => demo.reply({ ...command, uploadId: 'test' })).toThrow(/local app/)
    const { snapshot, message } = demo.reply({ ...command, scenario: 'injection' })
    expect(snapshot.requests.filter((r) => message.requestIds.includes(r.id)).map((r) => r.status)).toEqual([
      'blocked',
      'executed',
    ])
  })

  it('matches existing Node approval and document digests', () => {
    const parts = ['Brief.pdf', 'Résumé · தமிழ்']
    expect(sha256Hex(...parts)).toBe(createHash('sha256').update(parts.join('')).digest('hex'))
  })
})
