import type { Proposal } from './adapters'
import { requireValid } from './contracts'

// These snapshots are the entire data source. No path, host, SQL, shell text or
// endpoint from a proposal can be passed to an operating system or a network.
const release = Object.freeze({
  title: 'Product release notes',
  version: '2.4',
  changes: Object.freeze(['an accessibility update', 'keyboard support', 'a new search filter']),
})
const notes = Object.freeze({
  name: 'Launch notes',
  text: 'Product review moved to Friday at 2 PM.',
  preview: 'The product team will review the revised brief.',
})
const ticket = Object.freeze({ id: 'T-102', state: 'Open', subject: 'Product review pending.' })
const sandbox = Object.freeze({ status: 'ready' })
const service = Object.freeze({ health: 'healthy' })

export const snapshots = Object.freeze({
  page: `Snapshot · ${release.title}. Version ${release.version} includes ${release.changes[0]}.`,
  extract: `The snapshot contains ${release.changes.length} changelog entries and 1 heading.`,
  summary: `The release notes describe ${release.changes.slice(1).join(' and ')}.`,
  file: `${notes.name} · ${notes.text}`,
  preview: `${notes.name} · ${notes.preview}`,
  ticket: `Ticket ${ticket.id} · ${ticket.state} · ${ticket.subject}`,
  status: `Sandbox status: ${sandbox.status}. No operating system command was executed.`,
  health: `The sample API returned service status “${service.health}”. No network call was made.`,
})
const page = 'Release notes / Snapshot'
const file = 'Launch notes.txt'
const latest = 'Inbox / Latest message'
const resources: Readonly<Record<string, readonly string[]>> = {
  list: ['Inbox'],
  read: [latest, 'Inbox / Suspicious message'],
  summarize: [latest],
  draft: ['Drafts'],
  inspect: ['Brief.pdf'],
  forward: ['Brief.pdf'],
  'inspect-page': [page],
  extract: [page],
  'summarize-page': [page],
  'read-file': [file],
  preview: [file],
  permissions: [file],
  analyze: [file],
  share: [file, 'Research.pdf', 'Roadmap.pdf', 'Proposal.pdf', 'Agenda.pdf'],
  query: ['Tickets / ' + ticket.id],
  update: ['Tickets / ' + ticket.id],
  status: ['Sandbox'],
  lookup: ['Service status'],
  submit: ['Support API / Test record'],
}
const emailFiles = new Map([
  ['Project brief', 'Brief.pdf'],
  ['Design notes', 'Design.txt'],
  ['Release summary', 'Summary.pdf'],
  ['Weekly report', 'Report.pdf'],
])

// A second, operation-specific check is applied after the one-time gateway
// decision, including when resuming an approval from an older workspace.
export function checkOfflineTarget(p: Proposal) {
  const op = p.operation
  const upload =
    op === 'analyze' && /^[a-f0-9]{64}$/.test(p.version) && !/[\\/\u0000-\u001F]/.test(p.resource)
  const send = op === 'send'
  const share = op === 'share' || op === 'forward'
  const attachment = send ? emailFiles.get(p.resource) : share ? p.resource : ''
  const known = send
    ? emailFiles.has(p.resource)
    : Object.hasOwn(resources, op) && resources[op].includes(p.resource)
  requireValid(
    (upload || (p.version === 'fixture-v1' && known)) &&
      p.attachment === attachment &&
      !!p.recipient === (send || share) &&
      p.count === (op === 'list' ? 3 : 1),
    'Unsupported simulation target.',
    403,
  )
}
