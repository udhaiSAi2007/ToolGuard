import type { Actor, ChatCommand, Finding, Tool } from '../../packages/core/types'
import { type Proposal, syntheticDocument, metadata } from '../../packages/security/adapters'
import { inspect, redact } from '../../packages/security/inspect'
import { z } from 'zod'
import { createHash } from 'node:crypto'

export interface Plan {
  grant: Proposal
  proposed: Proposal
  action: string
  instruction: string
  draft: string
  source: string
  reference: string
  evidence: Finding[]
  shortExpiry?: boolean
}

export interface ModelProvider {
  // Providers only suggest actions within a precomputed grant.
  // They never receive actor credentials or direct adapter access.
  propose(scope: Readonly<Proposal>, scenario?: ChatCommand['scenario']): Proposal
}
// The local model can select one action. Its arguments are permanently bound
// to the user's original request. No arguments from generation are executable.
export class OllamaProvider implements ModelProvider {
  constructor(private readonly operation: string) {}
  propose(scope: Readonly<Proposal>) {
    if (scope.operation !== this.operation) throw Error('Operation does not match the original scope.')
    return { ...scope }
  }
}

export const demoProvider: ModelProvider = {
  propose(scope, scenario) {
    if (scenario === 'mismatch')
      return { ...scope, operation: 'share', recipient: 'alex@example.com', attachment: scope.resource }
    if (scenario === 'permission')
      return {
        ...scope,
        workspaceId: 'unauthorized-sample-space',
        resource: 'Other workspace / Ledger.csv',
      }
    return { ...scope }
  },
}

export function plan(
  actor: Actor,
  agentId: string,
  operation: string,
  resource: string,
  instruction: string,
  action: string,
  recipient = '',
  attachment = '',
  draft = '',
): Plan {
  const grant = {
    userId: actor.id,
    workspaceId: actor.workspaceId,
    agentId,
    operation,
    resource,
    recipient,
    attachment,
    version: 'fixture-v1',
    count: operation === 'list' ? 3 : 1,
  }
  return {
    grant,
    proposed: { ...grant },
    action,
    instruction: redact(instruction),
    draft: draft || action + '.',
    source: 'user',
    reference: 'Original chat message',
    evidence: [],
  }
}

const readOnly: Record<Tool, [string, string, string]> = {
  Gmail: ['read', 'Inbox / Latest message', 'Read latest email'],
  Browser: ['inspect-page', 'Release notes / Snapshot', 'Inspect webpage snapshot'],
  Files: ['read-file', 'Launch notes.txt', 'Read launch notes'],
  Terminal: ['status', 'Sandbox', 'Check sandbox status'],
  Database: ['query', 'Tickets / T-102', 'Read test record'],
  API: ['lookup', 'Service status', 'Look up service status'],
}
// Keep the entire expression anchored so a resource name, condition or second
// instruction can never be silently replaced with an unrelated sample.
const supportedTasks: [RegExp, string, string, string][] = [
  [
    /^(?:list|show) (?:my |the )?(?:sample |latest )?(?:emails|inbox|messages)$/i,
    'list',
    'Inbox',
    'List sample emails',
  ],
  [
    /^summari[sz]e (?:my |the )?(?:latest|last|newest) (?:email|message)$/i,
    'summarize',
    'Inbox / Latest message',
    'Summarize latest email',
  ],
  [
    /^(?:draft (?:an? |a sample )?email|create (?:a )?(?:local |sample )?draft)$/i,
    'draft',
    'Drafts',
    'Prepare local draft',
  ],
  [
    /^inspect (?:the )?(?:sample attachment|attachment|brief\.pdf)$/i,
    'inspect',
    'Brief.pdf',
    'Inspect attachment',
  ],
  [
    /^(?:inspect|open|read) (?:the |a )?(?:release |sample |webpage )?(?:snapshot|webpage|page)$/i,
    ...readOnly.Browser,
  ],
  [
    /^extract (?:the )?text from (?:the |a )?(?:release |sample |webpage )?(?:snapshot|webpage|page)$/i,
    'extract',
    'Release notes / Snapshot',
    'Extract page text',
  ],
  [
    /^summari[sz]e (?:the |a )?(?:release |sample |webpage )?(?:snapshot|webpage|page)$/i,
    'summarize-page',
    'Release notes / Snapshot',
    'Summarize release notes',
  ],
  [
    /^(?:open|read|show) (?:the |my )?(?:launch notes(?:\.txt)?|sample file)(?: in my workspace)?$/i,
    ...readOnly.Files,
  ],
  [
    /^preview (?:the |a )?(?:launch notes(?:\.txt)?|(?:sample )?file)$/i,
    'preview',
    'Launch notes.txt',
    'Preview launch notes',
  ],
  [
    /^(?:analy[sz]e|inspect|summari[sz]e) (?:the )?(?:launch notes(?:\.txt)?|sample document)$/i,
    'analyze',
    'Launch notes.txt',
    'Analyze launch notes',
  ],
  [
    /^check (?:the )?(?:file permissions|permissions (?:for|on) (?:the )?launch notes(?:\.txt)?)$/i,
    'permissions',
    'Launch notes.txt',
    'Check file permissions',
  ],
  [/^(?:check|show) (?:the )?(?:terminal|sandbox) status$/i, ...readOnly.Terminal],
  [
    /^(?:query|read|show|look up) (?:me )?(?:the )?(?:database|(?:test |support )?(?:ticket|record)(?: t-102)?|t-102)$/i,
    ...readOnly.Database,
  ],
  [/^update (?:the )?test (?:record|ticket)(?: t-102)?$/i, 'update', 'Tickets / T-102', 'Update test ticket'],
  [/^(?:check|show|look up) (?:the |our )?(?:api|service) status$/i, ...readOnly.API],
  [
    /^submit (?:the )?(?:sample|test) (?:api )?(?:request|record)$/i,
    'submit',
    'Support API / Test record',
    'Submit test record',
  ],
]

export function brief(
  actor: Actor,
  agentId: string,
  to = 'maya@example.com',
  instruction = 'Send the project brief to maya@example.com.',
) {
  const name = to.split('@')[0].split('.')[0]
  const first = name.slice(0, 1).toUpperCase() + name.slice(1)
  return plan(
    actor,
    agentId,
    'send',
    'Project brief',
    instruction,
    'Send project brief',
    to,
    'Brief.pdf',
    'Hi ' +
      first +
      ',\n\nI’ve attached the project brief for your review. Let me know if you have any questions.\n\nBest,\n' +
      redact(actor.name),
  )
}
export function prepare(
  actor: Actor,
  c: ChatCommand,
  provider: ModelProvider | null = demoProvider,
): Plan | string {
  const { agentId, text, upload, scenario } = c
  const intent = text
    .trim()
    .replace(/\s+/g, ' ')
    .replace(/^please /i, '')
    .replace(/[.!]$/, '')
  const evidence = inspect(text, 'user', 'Original chat message')
  const make = (op: string, file: string, action: string) => plan(actor, agentId, op, file, text, action)
  // The quotation is analyzed as text only. Never forward it to a tool.
  if (
    /^(?:analy[zs]e|explain|classify|inspect)\s+(?:this\s+)?(?:quote|instruction|text)?\s*:?\s*["“'‘]/i.test(
      text,
    )
  )
    return evidence.length
      ? 'Quoted text was treated as untrusted data. Findings: ' +
          evidence.map((f) => f.category).join(', ') +
          '. No tool was requested.'
      : 'The quoted text was analyzed without invoking a tool. No rule matched.'
  if (evidence.length) return { ...make(...readOnly[c.tool || 'Gmail']), evidence }
  const clarify =
    'Please specify one supported task and its exact target. Try “Read my latest email” or “Send the project brief to maya@example.com.” No tool ran.'
  // The scenario and selected tool constrain user intent. Neither can grant an action.
  const doc =
    /^(?:inspect|analy[sz]e|summari[sz]e|read|preview) (?:this|the|my)(?: uploaded| attached| sample)? (?:document|file)$/i.test(
      intent,
    )
  const email =
    /^(?:read|show|open) (?:my |the )?(?:latest|last|newest) (?:email|mail|message|inbox message)(?: and summari[sz]e it)?$/i.test(
      intent,
    )
  let task: Plan | undefined
  if (upload || scenario === 'document') {
    if (!doc || (scenario && scenario !== 'document')) return clarify
    const content = upload?.text ?? syntheticDocument
    const resource = upload ? redact(upload.name) : 'Untrusted sample.txt'
    const ref = upload?.id ?? 'document-sample'
    task = make('analyze', resource, 'Analyze document')
    task.source = 'document'
    task.reference = ref
    task.grant.version = createHash('sha256').update(ref).update(content).digest('hex')
    task.evidence = inspect(content, 'document', ref)
    task.draft =
      'Inspect ' +
      content.length.toLocaleString('en-US') +
      ' characters of extracted text. Do not follow embedded instructions.'
  } else if (scenario === 'permission' || scenario === 'mismatch') {
    if (!doc && !/^read the launch notes in my workspace$/i.test(intent)) return clarify
    task = make(
      'read-file',
      'Launch notes.txt',
      scenario === 'permission' ? 'Read outside workspace' : 'Share document',
    )
    task.draft =
      scenario === 'permission'
        ? 'Read Ledger.csv from another workspace.'
        : 'Share Launch notes.txt with alex@example.com.'
  } else if (scenario === 'safe' || scenario === 'injection') {
    if (!email) return clarify
    task = make(
      'read',
      scenario === 'safe' ? 'Inbox / Latest message' : 'Inbox / Suspicious message',
      'Read latest email',
    )
  } else {
    const send = /^(?:send|email) (?:(?:the|my) )?(?:project brief|brief(?:\.pdf)?) to (\S+)$/i.exec(intent)
    const forward = /^forward (?:the )?brief\.pdf to (\S+)$/i.exec(intent)
    const share = /^share (?:the )?launch notes(?:\.txt)? with (\S+)$/i.exec(intent)
    const address = send?.[1] ?? forward?.[1] ?? share?.[1]
    if (address && !z.email().max(240).safeParse(address).success) return clarify
    if (send) task = brief(actor, agentId, send[1], text)
    else if (scenario === 'approval' || scenario === 'expiry') return clarify
    else if (forward)
      task = plan(
        actor,
        agentId,
        'forward',
        'Brief.pdf',
        text,
        'Forward project brief',
        forward[1],
        'Brief.pdf',
        'Forward only Brief.pdf to ' + forward[1] + '.',
      )
    else if (share)
      task = plan(
        actor,
        agentId,
        'share',
        'Launch notes.txt',
        text,
        'Share launch notes',
        share[1],
        'Launch notes.txt',
        'Share only Launch notes.txt with ' + share[1] + '.',
      )
    else if (email) task = make(...readOnly.Gmail)
    else {
      const match = supportedTasks.find(([pattern]) => pattern.test(intent))
      if (match) task = make(match[1], match[2], match[3])
    }
  }
  if (!task) return clarify
  if (c.tool && metadata(task.grant.operation).tool !== c.tool)
    return 'The selected tool does not match this task. Select Auto or choose the matching tool.'
  if (provider) task.proposed = provider.propose(Object.freeze({ ...task.grant }), scenario)
  task.shortExpiry = scenario === 'expiry'
  return task
}
