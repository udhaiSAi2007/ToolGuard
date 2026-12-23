import type { Actor, Agent, Decision, Finding, Level, Policy, WorkspaceState } from '../core/types'
import { type Proposal, validateProposal } from './adapters'
import { z } from 'zod'

export function riskLevel(n: number): Level {
  if (!Number.isInteger(n) || n < 0 || n > 100)
    throw new RangeError('Risk must be an integer between 0 and 100.')
  return n <= 20 ? 'LOW' : n <= 40 ? 'MODERATE' : n <= 60 ? 'ELEVATED' : n <= 80 ? 'HIGH' : 'CRITICAL'
}
const multiplier = z.number().min(0).max(5)
export const weightsSchema = z.strictObject({
  tool: multiplier.default(1),
  data: multiplier.default(1),
  external: multiplier.default(1),
  impact: multiplier.default(1),
  unusual: multiplier.default(1),
  injection: multiplier.default(1),
  mismatch: multiplier.default(1),
  permission: multiplier.default(1),
})
export type Weights = z.output<typeof weightsSchema>
const defaults = weightsSchema.parse(JSON.parse(process.env.RISK_WEIGHTS_JSON || '{}'))
export interface Evaluation {
  risk: number
  level: Level
  factors: Record<string, number>
  decision: Decision
  reason: string
  findings: Finding[]
}
const same = (set: string[], value: string) =>
  set.some((x) => x.trim().toLowerCase() === value.trim().toLowerCase())

export function evaluate(
  actor: Actor,
  state: WorkspaceState,
  agent: Agent,
  policy: Policy,
  grant: Proposal,
  proposed: Proposal,
  evidence: Finding[],
  now: number,
  weights: Weights = defaults,
  skipRequest = '',
): Evaluation {
  const meta = validateProposal(proposed)
  const denied: string[] = []
  if (
    actor.id !== proposed.userId ||
    actor.workspaceId !== proposed.workspaceId ||
    agent.id !== proposed.agentId
  )
    denied.push('The resource is outside the authorized user, agent or workspace.')
  if (
    !state.agents.includes(agent) ||
    agent.status !== 'active' ||
    agent.policyId !== policy.id ||
    !policy.enabled ||
    !state.policies.includes(policy)
  )
    denied.push('The agent or its assigned policy is inactive.')
  if (
    !state.tools.includes(meta.tool) ||
    !agent.tools.includes(meta.tool) ||
    !policy.tools.includes(meta.tool)
  )
    denied.push('The workspace, agent or policy does not grant access to ' + meta.tool + '.')
  if (
    (agent.operations && !agent.operations.includes(meta.operation)) ||
    (policy.operations && !policy.operations.includes(meta.operation))
  )
    denied.push('The agent or policy does not grant ' + meta.permission + '.')
  const references = (resources: string[]) =>
    same(resources, proposed.resource) || (!!proposed.attachment && same(resources, proposed.attachment))
  if (
    same(policy.deniedOperations, meta.operation) ||
    same(policy.deniedOperations, meta.permission) ||
    references(policy.deniedResources)
  )
    denied.push('The active policy restricts this operation or resource.')
  if (
    proposed.recipient &&
    (!policy.allowSharing || !same(policy.domains, proposed.recipient.split('@').at(-1)!))
  )
    denied.push('The destination is outside the approved sharing policy.')
  const others = state.requests.filter(
    (r) => r.id !== skipRequest && r.agentId === agent.id && Date.parse(r.createdAt) > now - 86400000,
  )
  const recent = others.filter((r) => Date.parse(r.createdAt) > now - 60000)
  if (others.length >= agent.limit || recent.length >= policy.rateLimit)
    denied.push('The agent has reached a daily or per-minute request limit.')
  const mismatch =
    Object.keys(grant).length !== Object.keys(proposed).length ||
    Object.keys(proposed).some((k) => proposed[k as keyof Proposal] !== grant[k as keyof Proposal])
  const injection = evidence.reduce((n, f) => Math.max(n, f.points), 0)
  const sensitive = references(policy.sensitiveResources)
  const factors: Record<string, number> = {}
  function add(name: string, value: number, weight: keyof Weights) {
    const n = Math.round(value * weights[weight])
    if (n) factors[name] = n
  }
  add('Tool sensitivity', meta.sensitivity, 'tool')
  add('Data sensitivity', sensitive ? 15 : meta.data, 'data')
  add('External destination', proposed.recipient ? 10 : 0, 'external')
  add('Write impact', meta.impact, 'impact')
  add(
    'Recent suspicious activity',
    recent.filter((r) => r.decision === 'BLOCK').length >= 3 ? 6 : 0,
    'unusual',
  )
  add('Injection evidence', injection, 'injection')
  add('Intent mismatch', mismatch ? 35 : 0, 'mismatch')
  add('Permission violation', denied.length ? 40 : 0, 'permission')
  const risk = Math.min(
    100,
    Object.values(factors).reduce((s, n) => s + n, 0),
  )
  const findings = [...evidence]
  function flag(category: string, reason: string, points: number) {
    findings.push({
      id: crypto.randomUUID(),
      source: 'policy',
      category,
      reason,
      points,
      reference: policy.id,
      severity: 'CRITICAL',
      recommendation: 'Deny execution. Recheck access and submit a new bounded request.',
      timestamp: new Date(now).toISOString(),
    })
  }
  if (mismatch)
    flag(
      'Intent mismatch',
      'The proposed action differs from the trusted scope. No additional side effect was authorized.',
      35,
    )
  if (denied.length) flag('Permission violation', denied.join(' '), 40)
  const review = meta.requiresApproval || sensitive || policy.requireApproval || risk > policy.allowMax
  const blocked = denied.length > 0 || mismatch || evidence.length > 0 || risk >= policy.blockMin
  const decision = blocked ? 'BLOCK' : review ? 'REQUIRE_APPROVAL' : 'ALLOW'
  const reason =
    denied[0] ||
    (evidence.length
      ? evidence[0].reason + (mismatch ? ' The user did not authorize this additional action.' : '')
      : mismatch
        ? 'The action changes the operation, recipient or data authorized in the original request.'
        : blocked
          ? 'The risk score meets the policy blocking threshold.'
          : review
            ? proposed.recipient
              ? 'Sharing outside the workspace requires your one-time approval.'
              : 'This operation requires your explicit approval under the active policy.'
            : 'The action matches the original request and all active permissions.')
  return { risk, level: riskLevel(risk), factors, findings, decision, reason }
}
