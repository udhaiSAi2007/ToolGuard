import type { Actor, Policy, WorkspaceState } from '../core/types'
import { grantedOperations } from '../core/operations'
import { commands } from './contracts'
import { evaluate } from './engine'

// No adapters, persisted tickets or approval records are created by a preview.
export function previewPolicy(state: WorkspaceState, user: Actor, rules: unknown) {
  const parsed = commands.safeParse({ type: 'savePolicy', policy: rules })
  if (!parsed.success || parsed.data.type !== 'savePolicy')
    throw Error('Check domains, tool access, rates and thresholds.')
  const rulesId = parsed.data.policy.id
  const policy: Policy = {
    ...parsed.data.policy,
    operations: grantedOperations(
      parsed.data.policy,
      state.policies.find((p) => p.id === rulesId),
    ),
    id: parsed.data.policy.id || 'preview',
    version: parsed.data.policy.version ?? 1,
  }
  const member = state.agents.find((a) => a.policyId === policy.id) ?? state.agents[0]
  if (!member) return []
  const agent = { ...member, policyId: policy.id }
  const view = { ...state, agents: [agent], policies: [policy] }
  return [
    ['read', 'Inbox / Latest message', ''],
    ['send', 'Project brief', 'maya@example.com'],
    ['share', 'Payroll.csv', 'reviewer@example.com'],
    ['update', 'Tickets / T-102', ''],
  ].map(([operation, resource, recipient]) => {
    const proposal = {
      operation,
      resource,
      recipient,
      agentId: agent.id,
      userId: user.id,
      workspaceId: user.workspaceId,
      count: 1,
      attachment: operation === 'send' ? 'Brief.pdf' : operation === 'share' ? resource : '',
      version: 'preview',
    }
    const { risk, decision, reason } = evaluate(user, view, agent, policy, proposal, proposal, [], Date.now())
    return { operation, resource, recipient, risk, decision, reason, agent: agent.name }
  })
}
