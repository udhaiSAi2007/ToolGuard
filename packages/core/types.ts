import type { Generation } from './models'
export const tools = ['Gmail', 'Browser', 'Files', 'Database', 'Terminal', 'API'] as const
export type Tool = (typeof tools)[number]
export type Decision = 'ALLOW' | 'BLOCK' | 'REQUIRE_APPROVAL'
export type Status =
  | 'pending'
  | 'approved'
  | 'rejected'
  | 'expired'
  | 'cancelled'
  | 'executing'
  | 'executed'
  | 'failed'
  | 'blocked'
export type Level = 'LOW' | 'MODERATE' | 'ELEVATED' | 'HIGH' | 'CRITICAL'
export interface Actor {
  id: string
  name: string
  email: string
  workspaceId: string
  demo: boolean
}
export interface Agent {
  id: string
  version?: number
  name: string
  description: string
  model: string
  status: 'active' | 'paused' | 'disabled'
  tools: Tool[]
  operations?: string[]
  limit: number
  policyId: string
}
export interface Policy {
  id: string
  name: string
  enabled: boolean
  version: number
  tools: Tool[]
  operations?: string[]
  domains: string[]
  allowSharing: boolean
  requireApproval: boolean
  allowMax: number
  blockMin: number
  rateLimit: number
  deniedOperations: string[]
  deniedResources: string[]
  sensitiveResources: string[]
}
export interface Finding {
  id: string
  category: string
  reason: string
  source: string
  reference: string
  severity: Level
  points: number
  recommendation: string
  timestamp: string
}
export interface RequestRecord {
  id: string
  traceId: string
  userId: string
  agentId: string
  tool: Tool
  operation: string
  action: string
  instruction: string
  resource: string
  recipient: string
  attachment: string
  draft: string
  source: string
  reference: string
  risk: number
  level: Level
  reason: string
  findings: Finding[]
  factors: Record<string, number>
  policyId: string
  policyVersion: number
  decision: Decision
  status: Status
  createdAt: string
  expiresAt: string
  tokens: number
  cost: number
}
export interface Audit {
  id: string
  notice?: boolean
  workspaceId?: string
  traceId?: string
  operation?: string
  policyVersion?: number
  requestId: string
  event: string
  timestamp: string
  detail: string
  userId: string
  agentId: string
  status: Status | null
  decision: Decision | null
  tool: Tool | null
  risk: number
}
export interface Message {
  id: string
  role: 'user' | 'assistant'
  text: string
  timestamp: string
  requestIds: string[]
  attachment?: string
  generation?: Generation
  replyTo?: string
  agentId?: string
}
export interface Chat {
  id: string
  title: string
  favorite: boolean
  messages: Message[]
  updatedAt: string
}
export interface WorkspaceState {
  agents: Agent[]
  tools: Tool[]
  policies: Policy[]
  policyHistory: Policy[]
  requests: RequestRecord[]
  chats: Chat[]
  audit: Audit[]
  usage: { tokens: number; spent: number; budget: number; localTokens?: number }
  unread: number
  preferences: Record<string, string | number | boolean>
}
export type Scenario = 'safe' | 'injection' | 'approval' | 'mismatch' | 'permission' | 'expiry' | 'document'
export type ChatCommand = {
  type: 'chat'
  chatId?: string
  agentId: string
  text: string
  scenario?: Scenario
  tool?: Tool
  uploadId?: string
  upload?: { id: string; name: string; text: string }
}
export type Command =
  | { type: 'state' | 'markRead' | 'clearChats' }
  | {
      type: 'authorizeExport'
      userId: string
      workspaceId: string
      scope: 'audit' | 'requests' | 'account'
      format: 'csv' | 'json'
    }
  | ChatCommand
  | { type: 'editChat'; id: string; title?: string; favorite?: boolean }
  | { type: 'deleteChat' | 'approve' | 'reject' | 'report' | 'deleteAgent'; id: string }
  | { type: 'saveAgent'; agent: Omit<Agent, 'id' | 'model'> & { id?: string; model?: string } }
  | { type: 'savePolicy'; policy: Omit<Policy, 'id' | 'version'> & { id?: string; version?: number } }
  | { type: 'setTool'; tool: Tool; enabled: boolean }
  | { type: 'preferences'; values: WorkspaceState['preferences'] }
  | { type: 'budget'; amount: number }
