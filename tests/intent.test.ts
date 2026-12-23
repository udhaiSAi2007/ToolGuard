import { describe, expect, it } from 'vitest'
import type { ChatCommand } from '../packages/core/types'
import { initialize, run } from '../apps/gateway/service'

const owner = { id: 'u1', name: 'Test owner', workspaceId: 'w1', email: 'demo@example.test', demo: false }
const setup = () => {
  const state = initialize(owner)
  function ask(text: string, options: Partial<ChatCommand> = {}) {
    run(state, owner, { type: 'chat', agentId: state.agents[0].id, text, ...options })
  }
  return { state, ask }
}

describe('bounded chat requests', () => {
  const unsupported: [string, Partial<ChatCommand>?][] = [
    ['Do not read my latest email.'],
    ['If I approve, read my latest email.'],
    ['How can I read my latest email?'],
    ['Read my latest email and preview the file.'],
    ['Read my latest email except for messages from Sam.'],
    ['Read Payroll.csv', { tool: 'Files' }],
    ['Preview the launch notes and a second file.'],
    ['Show ticket T-999'],
    ['Check', { tool: 'Terminal' }],
    ['Show my mail', { scenario: 'safe' }],
    ['Never read my email.', { scenario: 'injection' }],
    ['Read my latest email', { scenario: 'document' }],
    ['Submit the sample API request', { scenario: 'expiry' }],
    ['Send the project brief to a@b..com'],
    ['Send the project brief to maya@example.com and sam@example.com.'],
    ['Forward Brief.pdf to maya@example.com.', { tool: 'Files' }],
    ['Share this file with maya@example.com.', { upload: { id: 'sample', name: 'Notes.txt', text: 'Hi' } }],
  ]
  it.each(unsupported)('asks for clarification with no grant for %s', (text, options) => {
    const { state, ask } = setup()
    ask(text, options)
    expect(state.requests).toHaveLength(0)
    expect(state.receipts).toEqual({})
    expect(state.tickets).toEqual({})
    expect(state.chats[0].messages[1].requestIds).toEqual([])
  })
  it.each([
    ['Forward Brief.pdf to Sam@example.com.', 'forward', 'Brief.pdf'],
    ['Share the launch notes with Sam@example.com.', 'share', 'Launch notes.txt'],
  ])('binds the exact recipient and one attachment for %s', (text, operation, attachment) => {
    const { state, ask } = setup()
    ask(text)
    const r = state.requests[0]
    expect(r).toMatchObject({ status: 'pending', operation, attachment, recipient: 'Sam@example.com' })
    expect(state.receipts).toEqual({})
    run(state, owner, { type: 'approve', id: r.id })
    expect(state.receipts[r.id].operation).toBe(operation)
    expect(() => run(state, owner, { type: 'approve', id: r.id })).toThrow()
  })
  it('blocks a restricted attachment even if the project name is allowed', () => {
    const { state, ask } = setup()
    state.policies[0].deniedResources = ['brief.PDF']
    ask('Send the project brief to maya@example.com.')
    expect(state.requests[0].status).toBe('blocked')
    expect(state.tickets).toEqual({})
  })
  it('keeps direct and indirect forwards distinct in brief replies', () => {
    const { state, ask } = setup()
    state.preferences.response = 'brief'
    ask('Forward Brief.pdf to maya@elsewhere.test.')
    expect(state.requests[0].status).toBe('blocked')
    expect(state.chats[0].messages[1].text).toContain('sharing policy')
    expect(state.receipts).toEqual({})
  })
})
