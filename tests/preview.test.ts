import { it, expect } from 'vitest'
import { randomUUID } from 'node:crypto'
import { initialize } from '../apps/gateway/service'
import { previewPolicy } from '../packages/security/preview'
const actor = {
  id: randomUUID(),
  workspaceId: randomUUID(),
  email: 'example@example.test',
  name: 'Reviewer',
  demo: false,
}
it('applies candidate permissions and thresholds without enqueuing any real request', () => {
  const s = initialize(actor)
  const before = structuredClone(s)
  const policy = s.policies[0]
  expect(previewPolicy(s, actor, policy).map((x) => x.decision)).toEqual([
    'ALLOW',
    'REQUIRE_APPROVAL',
    'REQUIRE_APPROVAL',
    'REQUIRE_APPROVAL',
  ])
  const restricted = previewPolicy(s, actor, {
    ...policy,
    domains: [],
    deniedOperations: ['read'],
    tools: ['Gmail'],
  })
  expect(restricted.every((x) => x.decision === 'BLOCK')).toBe(true)
  expect(previewPolicy(s, actor, { ...policy, requireApproval: true })[0].decision).toBe('REQUIRE_APPROVAL')
  expect(() => previewPolicy(s, actor, { ...policy, domains: ['invalid'] })).toThrow()
  expect(s).toEqual(before)
})
