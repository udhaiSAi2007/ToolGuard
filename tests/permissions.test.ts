import { it, expect } from 'vitest'
import { initialize, run } from '../apps/gateway/service'
import { registry } from '../packages/security/adapters'
import { previewPolicy } from '../packages/security/preview'
import { operations } from '../packages/core/operations'

const actor = {
  id: 'test',
  workspaceId: 'demo-tenant',
  name: 'Reviewer',
  email: 'user@example.test',
  demo: false,
}
const task = 'Send the project brief to maya@example.com.'
it('publishes the complete adapter catalogue with accurate approval labels', () => {
  expect(operations.map((o) => o.id).sort()).toEqual(registry.map((op) => op.operation).sort())
  expect(new Set(operations.map((o) => o.id)).size).toBe(operations.length)
  operations.forEach((o) =>
    expect(registry.find((op) => op.operation === o.id)).toMatchObject({
      tool: o.tool,
      requiresApproval: !!o.review,
    }),
  )
})
it.each(operations)('matches the approved $tool example for $id', (op) => {
  const s = initialize(actor)
  const command = { type: 'chat' as const, text: op.example, tool: op.tool, agentId: s.agents[0].id }
  run(s, actor, command)
  expect(s.requests[0]).toMatchObject({ operation: op.id, status: op.review ? 'pending' : 'executed' })
  run(s, actor, { type: 'saveAgent', agent: { ...s.agents[0], operations: [] } })
  run(s, actor, command)
  expect(s.requests[0]).toMatchObject({ operation: op.id, status: 'blocked' })
  expect(s.receipts[s.requests[0].id]).toBeUndefined()
  expect(s.tickets).toEqual({})
})
it('rejects missing and stale versions for policies and agents', () => {
  const s = initialize(actor)
  const agent = { ...s.agents[0] },
    policy = { ...s.policies[0] }
  run(s, actor, { type: 'saveAgent', agent: { ...agent, operations: ['read'] } })
  run(s, actor, { type: 'savePolicy', policy: { ...policy, operations: [] } })
  for (const version of [undefined, 1]) {
    expect(() => run(s, actor, { type: 'savePolicy', policy: { ...policy, version } })).toThrow(/changed/)
    expect(() => run(s, actor, { type: 'saveAgent', agent: { ...agent, version } })).toThrow(/changed/)
  }
  expect(s.agents[0].operations).toEqual(['read'])
  expect(s.policies[0].operations).toEqual([])
})
it('keeps a narrowed grant when a later edit omits permissions and invalidates open reviews', () => {
  const s = initialize(actor)
  const a = s.agents[0]
  run(s, actor, { type: 'chat', agentId: a.id, text: task })
  const pending = s.requests[0]
  run(s, actor, { type: 'saveAgent', agent: { ...a, operations: ['read'] } })
  expect(pending.status).toBe('cancelled')
  expect(() => run(s, actor, { type: 'approve', id: pending.id })).toThrow()
  run(s, actor, { type: 'saveAgent', agent: { ...a, operations: undefined, name: 'Test' } })
  run(s, actor, { type: 'chat', agentId: a.id, text: task })
  expect(s.requests[0].status).toBe('blocked')
  expect(s.receipts).toEqual({})
})
it('previews the same operation and attachment restrictions as execution', () => {
  const s = initialize(actor)
  const policy = s.policies[0]
  expect(previewPolicy(s, actor, { ...policy, deniedResources: ['brief.pdf'] })[1].decision).toBe('BLOCK')
  run(s, actor, { type: 'savePolicy', policy: { ...policy, operations: ['read'] } })
  expect(previewPolicy(s, actor, policy).map((r) => r.decision)).toEqual(['ALLOW', 'BLOCK', 'BLOCK', 'BLOCK'])
  run(s, actor, { type: 'chat', agentId: s.agents[0].id, text: task })
  expect(s.requests[0].status).toBe('blocked')
})
it('rejects unknown, duplicate or unrelated operations and requires opt-in on new tools', () => {
  const s = initialize(actor)
  const agent = { ...s.agents[0], tools: ['Files' as const] }
  for (const scope of [['status'], ['preview', 'preview'], ['invented']])
    expect(() => run(s, actor, { type: 'saveAgent', agent: { ...agent, operations: scope } })).toThrow()
  run(s, actor, { type: 'saveAgent', agent: { ...agent, id: undefined, version: undefined } })
  expect(s.agents.at(-1)?.operations).toContain('preview')
  expect(s.agents.at(-1)?.operations).not.toContain('share')
})
