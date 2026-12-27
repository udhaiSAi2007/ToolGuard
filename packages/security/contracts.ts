import { z } from 'zod'
import { localModels, gatewayModel } from '../core/models'
import { operations } from '../core/operations'
import { tools, type Command, type Actor } from '../core/types'

const id = z
  .string()
  .trim()
  .min(1)
  .max(160)
  .regex(/^[\w.:~-]+$/)
const label = z.string().trim().min(1).max(100)
const tool = z.enum(tools)
const finiteList = z.array(label).max(100)
const toolList = z
  .array(tool)
  .max(tools.length)
  .refine((xs) => new Set(xs).size === xs.length)
const operationList = z
  .array(z.enum(operations.map((o) => o.id)))
  .max(operations.length)
  .refine((ids) => new Set(ids).size === ids.length)
  .optional()
const scoped = (v: { tools: (typeof tools)[number][]; operations?: string[] }) =>
  !v.operations ||
  v.operations.every((id) => operations.some((op) => op.id === id && v.tools.includes(op.tool)))
const threshold = z.int().min(0).max(100)
const actor = z.strictObject({
  id,
  workspaceId: id,
  demo: z.boolean(),
  name: z.string().max(256),
  email: z.string().max(320),
}) satisfies z.ZodType<Actor>
const upload = z.object({ id, name: z.string().min(1).max(255), text: z.string().min(1).max(200_000) })
const agent = z
  .strictObject({
    id: z.uuid().optional(),
    name: label,
    description: z.string().max(600),
    model: label.optional(),
    version: z.int().positive().optional(),
    operations: operationList,
    status: z.enum(['active', 'paused', 'disabled']),
    tools: toolList,
    limit: z.int().min(1).max(1_000_000),
    policyId: id,
  })
  .refine(scoped)
const policy = z
  .strictObject({
    id: id.optional(),
    name: label,
    enabled: z.boolean(),
    version: z.int().positive().optional(),
    tools: toolList,
    operations: operationList,
    domains: z
      .array(
        z
          .string()
          .trim()
          .toLowerCase()
          .max(253)
          .regex(/^(?:[a-z0-9]+(?:-[a-z0-9]+)*\.)+[a-z]{2,63}$/),
      )
      .max(50),
    allowSharing: z.boolean(),
    requireApproval: z.boolean(),
    allowMax: threshold,
    blockMin: threshold,
    rateLimit: z.int().min(1).max(10000),
    deniedOperations: finiteList,
    deniedResources: finiteList,
    sensitiveResources: finiteList,
  })
  .refine(scoped)
  .refine((p) => p.blockMin > p.allowMax)
const prefKeys = [
  'collapsed',
  'reduced',
  'opaque',
  'glass',
  'intensity',
  'agent',
  'tool',
  'response',
  'alerts',
  'approvals',
  'emails',
  'critical',
  'usageAlerts',
  'retention',
  'cookies',
  'model',
  'avatar',
  'sidebar',
  'theme',
] as const
const values = z
  .partialRecord(z.enum(prefKeys), z.union([z.boolean(), z.string().max(240), z.number().min(0).max(36500)]))
  .refine((v) => v.model === undefined || v.model === 'demo' || localModels.some((m) => m === v.model))
export const commands = z.discriminatedUnion('type', [
  z.strictObject({ type: z.enum(['state', 'clearChats', 'markRead']) }),
  z.strictObject({
    type: z.literal('authorizeExport'),
    userId: id,
    workspaceId: id,
    scope: z.enum(['audit', 'requests', 'account']),
    format: z.enum(['csv', 'json']),
  }),
  z.strictObject({
    type: z.literal('chat'),
    agentId: z.uuid(),
    chatId: z.uuid().optional(),
    text: z.string().trim().min(1).max(4000),
    scenario: z
      .enum(['safe', 'injection', 'approval', 'mismatch', 'permission', 'expiry', 'document'])
      .optional(),
    tool: tool.optional(),
    upload: upload.optional(),
  }),
  z.strictObject({
    type: z.literal('editChat'),
    id: z.uuid(),
    title: label.optional(),
    favorite: z.boolean().optional(),
  }),
  z.strictObject({
    type: z.enum(['deleteChat', 'approve', 'reject', 'report', 'deleteAgent']),
    id: z.uuid(),
  }),
  z.strictObject({ type: z.literal('saveAgent'), agent }),
  z.strictObject({ type: z.literal('savePolicy'), policy }),
  z.strictObject({ type: z.literal('setTool'), tool, enabled: z.boolean() }),
  z.strictObject({ type: z.literal('preferences'), values }),
  z.strictObject({ type: z.literal('budget'), amount: z.number().min(0).max(1_000_000_000) }),
]) satisfies z.ZodType<Command>
// Only the trusted server transport can attach an inference result. Browser
// commands never take a completion, a grant or an execution status.
const localResult = z.strictObject({
  model: z.enum([...localModels, gatewayModel]),
  kind: z.enum(['chat', 'tool', 'security', 'regenerate', 'rejected']),
  inputTokens: z.int().min(0).max(100000),
  outputTokens: z.int().min(0).max(4096),
  durationMs: z.number().min(0).max(600000),
  tokensPerSecond: z.number().min(0).max(100000),
  answer: z.string().max(8192),
  operation: z.string().max(64).optional(),
  previousId: z.uuid().optional(),
  retryId: z.uuid().optional(),
})
export type LocalResult = z.infer<typeof localResult>
export const envelope = z
  .strictObject({ actor, command: commands, local: localResult.optional() })
  .refine((v) => !v.local || v.command.type === 'chat')

export class Refusal extends Error {
  constructor(
    message: string,
    public status = 400,
  ) {
    super(message)
  }
}
export function requireValid(test: unknown, message: string, status = 400): asserts test {
  if (!test) throw new Refusal(message, status)
}
