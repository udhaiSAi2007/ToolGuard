import type { Tool } from './types'

// Public labels and synthetic examples only. Execution and risk metadata stay in the gateway.
export type OperationInfo = {
  tool: Tool
  id: string
  label: string
  example: string
  review?: boolean
}
export const operations: OperationInfo[] = [
  { tool: 'Gmail', id: 'read', label: 'Read email', example: 'Read my latest email.' },
  { tool: 'Gmail', id: 'list', label: 'List emails', example: 'List sample emails.' },
  { tool: 'Gmail', id: 'summarize', label: 'Summarize email', example: 'Summarize the latest email.' },
  { tool: 'Gmail', id: 'draft', label: 'Create draft', example: 'Create a local draft.' },
  { tool: 'Gmail', id: 'inspect', label: 'Inspect attachment', example: 'Inspect Brief.pdf.' },
  {
    tool: 'Gmail',
    id: 'send',
    label: 'Send email',
    example: 'Send the project brief to maya@example.com.',
    review: true,
  },
  {
    tool: 'Gmail',
    id: 'forward',
    label: 'Forward attachment',
    example: 'Forward Brief.pdf to maya@example.com.',
    review: true,
  },
  { tool: 'Browser', id: 'inspect-page', label: 'Inspect page', example: 'Inspect the release snapshot.' },
  {
    tool: 'Browser',
    id: 'extract',
    label: 'Extract text',
    example: 'Extract text from the release snapshot.',
  },
  {
    tool: 'Browser',
    id: 'summarize-page',
    label: 'Summarize page',
    example: 'Summarize the release snapshot.',
  },
  { tool: 'Files', id: 'read-file', label: 'Read file', example: 'Read the launch notes.' },
  { tool: 'Files', id: 'preview', label: 'Preview file', example: 'Preview the launch notes.' },
  { tool: 'Files', id: 'analyze', label: 'Analyze document', example: 'Analyze the launch notes.' },
  { tool: 'Files', id: 'permissions', label: 'Check permissions', example: 'Check file permissions.' },
  {
    tool: 'Files',
    id: 'share',
    label: 'Share file',
    example: 'Share Launch notes.txt with maya@example.com.',
    review: true,
  },
  { tool: 'Database', id: 'query', label: 'Read ticket', example: 'Show ticket T-102.' },
  {
    tool: 'Database',
    id: 'update',
    label: 'Update ticket',
    example: 'Update the test ticket T-102.',
    review: true,
  },
  { tool: 'Terminal', id: 'status', label: 'Check sandbox status', example: 'Check terminal status.' },
  { tool: 'API', id: 'lookup', label: 'Look up status', example: 'Check API status.' },
  {
    tool: 'API',
    id: 'submit',
    label: 'Submit request',
    example: 'Submit the sample API request.',
    review: true,
  },
]

type Scope = { tools: Tool[]; operations?: string[] }
// Older workspaces granted a whole tool. Preserve that scope on existing tools
// while requiring explicit opt-in to sensitive actions on any newly added tool.
export function grantedOperations(next: Scope, prior?: Scope) {
  if (next.operations) return next.operations
  return operations
    .filter(
      (op) =>
        next.tools.includes(op.tool) &&
        (prior?.tools.includes(op.tool) ? (prior.operations?.includes(op.id) ?? true) : !op.review),
    )
    .map((op) => op.id)
}
