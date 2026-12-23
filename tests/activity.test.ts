import { it, expect } from 'vitest'
import { csv, eventRows, notifications } from '../packages/core/activity'
import { initialize, run } from '../apps/gateway/service'

const a = { id: 'user', workspaceId: 'test', name: 'Sam', demo: false, email: 'sam@example.test' }
const scope = {
  type: 'authorizeExport',
  userId: a.id,
  workspaceId: a.workspaceId,
  scope: 'audit',
  format: 'json',
} as const
const send = 'Send the project brief to maya@example.com.'
it('requires the current workspace and account and logs authorization without the search text', () => {
  const s = initialize(a)
  for (const other of [{ workspaceId: 'other' }, { userId: 'someone' }]) {
    expect(() => run(s, a, { ...scope, ...other })).toThrow(/Workspace/)
  }
  expect(s.audit).toHaveLength(0)
  run(s, a, scope)
  expect(s.audit[0]).toMatchObject({ event: 'Export authorized', workspaceId: 'test', userId: 'user' })
})
it('exports only the chosen event with both historical and current status', () => {
  const s = initialize(a)
  run(s, a, { type: 'chat', agentId: s.agents[0].id, text: send })
  const event = s.audit[0]
  run(s, a, { type: 'reject', id: event.requestId })
  const selected = eventRows(s, a.workspaceId, true, new Set([event.id]))
  expect(selected).toHaveLength(1)
  expect(selected[0]).toMatchObject({
    workspace: a.workspaceId,
    status: 'pending',
    currentStatus: 'rejected',
    policyVersion: 1,
    trace: s.requests[0].traceId,
    operation: 'send',
  })
  expect(JSON.stringify(selected)).not.toMatch(/maya|draft|instruction|attachment|ticket/i)
})
it('keeps documents and their names out of event downloads', () => {
  const s = initialize(a)
  run(s, a, {
    type: 'chat',
    agentId: s.agents[0].id,
    text: 'Inspect this document.',
    upload: { id: 'f', name: 'Restricted.txt', text: 'Sensitive content' },
  })
  const data = eventRows(s, a.workspaceId, false, new Set([s.requests[0].id]))
  expect(data[0].resource).toBe('Document')
  expect(csv(data)).not.toMatch(/Restricted|Sensitive content/)
})
it('fixes column order and quotes spreadsheet formulas, whitespace and commas', () => {
  expect(
    csv([
      { a: '=SUM(1,2)', b: '"test"' },
      { b: 'item', a: ' +value' },
    ]),
  ).toBe('"a","b"\r\n"\'=SUM(1,2)","""test"""\r\n"\' +value","item"')
})
it('only delivers subscribed alerts, including spending thresholds and reports', () => {
  const s = initialize(a)
  s.preferences.approvals = false
  s.usage.budget = 0.01
  const c = { type: 'chat' as const, agentId: s.agents[0].id, text: send }
  run(s, a, c)
  expect(notifications(s).map((n) => n.event)).toEqual(['Budget reached'])
  run(s, a, { type: 'markRead' })
  expect(notifications(s)).toEqual([])
  run(s, a, { type: 'report', id: s.requests[0].id })
  run(s, a, c)
  expect(notifications(s).map((n) => n.event)).toEqual(['Suspicious activity reported'])
  expect(s.unread).toBe(1)
})
