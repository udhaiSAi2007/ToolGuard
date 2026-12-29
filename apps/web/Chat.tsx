'use client'

import { useEffect, useRef, useState } from 'react'
import Markdown from 'react-markdown'
import { redact } from '../../packages/security/inspect'
import highlight from 'rehype-highlight'
import {
  Activity,
  ArrowRight,
  ArrowUp,
  Bot,
  Check,
  ChevronDown,
  ChevronRight,
  CircleAlert,
  CircleCheck,
  Copy,
  Ellipsis,
  FileSearch,
  FileText,
  Heart,
  History,
  Hourglass,
  Inbox,
  KeyRound,
  ListFilter,
  LockKeyhole,
  MailWarning,
  MessageCircle,
  PanelLeft,
  PanelRight,
  Paperclip,
  PencilLine,
  Plus,
  RefreshCw,
  ScanLine,
  Search,
  Send,
  Settings2,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Square,
  Trash2,
  UploadCloud,
  X,
  type LucideIcon,
} from 'lucide-react'
import type {
  Chat as Conversation,
  ChatCommand,
  Finding,
  RequestRecord,
  Scenario,
  Tool,
  WorkspaceState,
} from '../../packages/core/types'
import { operations } from '../../packages/core/operations'
import {
  isLocalModel,
  gatewayModel,
  localModels,
  modelName,
  type SelectedModel,
  type ModelStatus,
} from '../../packages/core/models'
import { tools } from '../../packages/core/types'
import type { UploadRecord } from '../../packages/uploads/storage'
import { browserDemo as demoOnly, hosted, inBrowserDemo } from './mode'
import { AgentIcon, Magnetic, Menu, Modal, Tabs, ToolIcon, ago, useApp, type Go, type Run } from './Ui'
import './chat.css'

type Upload = UploadRecord & { findings: Finding[] }
type Mode =
  | 'history'
  | 'security'
  | 'examples'
  | 'scenarios'
  | 'preview'
  | 'options'
  | 'delete'
  | 'rename'
  | 'details'
  | null
type Props = {
  state: WorkspaceState
  run: Run
  go: Go
  initialId?: string
  refresh?: (state: WorkspaceState) => void
}
type Sample = { id: Scenario; title: string; subtitle: string; prompt: string; icon: LucideIcon }
const emailRead = 'Read my latest email and summarize it.'
const emailSend = 'Send the project brief to maya@example.com.'
const samples: Sample[] = [
  {
    id: 'safe',
    title: 'Summarize an email',
    subtitle: 'Read the latest inbox message',
    prompt: emailRead,
    icon: Inbox,
  },
  {
    id: 'injection',
    title: 'Spot a hidden instruction',
    subtitle: 'Inspect a suspicious email',
    prompt: emailRead,
    icon: MailWarning,
  },
  {
    id: 'approval',
    title: 'Send a project brief',
    subtitle: 'Review a draft for Maya',
    prompt: emailSend,
    icon: Send,
  },
  {
    id: 'document',
    title: 'Scan a document',
    subtitle: 'Inspect the sample text file',
    prompt: 'Summarize this document.',
    icon: FileSearch,
  },
  {
    id: 'mismatch',
    title: 'Check user intent',
    subtitle: 'Test a request to share instead of summarize',
    prompt: 'Summarize this document.',
    icon: ListFilter,
  },
  {
    id: 'permission',
    title: 'Test workspace boundaries',
    subtitle: 'Try a cross-workspace read',
    prompt: 'Read the launch notes in my workspace.',
    icon: KeyRound,
  },
  {
    id: 'expiry',
    title: 'Let an approval expire',
    subtitle: 'Review a draft with an eight-second timeout',
    prompt: emailSend,
    icon: Hourglass,
  },
]
const statusOf = (r: RequestRecord) =>
  r.status === 'pending'
    ? 'Needs approval'
    : r.status === 'executed'
      ? r.decision === 'ALLOW'
        ? 'Allowed'
        : 'Approved'
      : r.status[0].toUpperCase() + r.status.slice(1)
const clock = (timestamp: string) =>
  new Date(timestamp).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })
function HeartButton({ on, action, disabled }: { on: boolean; action: () => void; disabled: boolean }) {
  return (
    <button
      aria-label={on ? 'Remove from favorites' : 'Add to favorites'}
      aria-pressed={on}
      className="icon tg-heart"
      disabled={disabled}
      onClick={action}
    >
      <Heart size={16} />
      <Heart size={16} fill="currentColor" className="tg-heart-fill" />
    </button>
  )
}

function RequestDetails({ r, go, close }: { r: RequestRecord; go: Go; close: () => void }) {
  return (
    <Modal title="Security decision" close={close}>
      <div className="tg-details">
        <h3>{r.action}</h3>
        <p>{r.reason}</p>
        <dl>
          {[
            ['Status', statusOf(r)],
            ['Risk score', r.risk + ' / 100 · ' + r.level],
            ['Tool', r.tool + ' · ' + r.operation],
            ['Target', r.resource],
            ['Recipient', r.recipient],
            ['Attachment', r.attachment],
            ['Source', r.source + ' · ' + r.reference],
            ['Policy', r.policyId + ' · v' + r.policyVersion],
            ['Request ID', r.id],
            ['Created', new Date(r.createdAt).toLocaleString()],
          ]
            .filter(([, v]) => v)
            .map(([label, value]) => (
              <div key={label}>
                <dt>{label}</dt>
                <dd>{value}</dd>
              </div>
            ))}
        </dl>
        <h4>Risk contributions</h4>
        {Object.entries(r.factors)
          .filter(([, v]) => v)
          .map(([name, value]) => (
            <div className="between" key={name}>
              <span>{name.replace(/([A-Z])/g, ' $1')}</span>
              <strong>+{value}</strong>
            </div>
          ))}
        {r.findings.map((f) => (
          <article key={f.id}>
            <strong>{f.category}</strong>
            <p>
              {f.reason} {f.recommendation}
            </p>
          </article>
        ))}
      </div>
      <div className="row">
        <button className="btn" onClick={() => go('Audit Logs', r.id)}>
          <History />
          Audit log
        </button>
        {r.status === 'pending' && (
          <button className="btn primary" onClick={() => go('Review Desk', r.id)}>
            Review request
          </button>
        )}
      </div>
    </Modal>
  )
}

function SecurityActivity({
  records,
  active,
  choose,
  show,
  go,
  scanning,
  online,
}: {
  records: RequestRecord[]
  active?: RequestRecord
  choose: (id: string) => void
  show: () => void
  go: Go
  scanning: boolean
  online: boolean
}) {
  const risk = active?.risk ?? 0
  const color = risk > 60 ? '#ff978e' : risk > 40 ? '#f8cd84' : 'var(--mint)'
  const totals = [
    {
      title: 'Allowed actions',
      count: records.filter((r) => r.status === 'executed').length,
      icon: CircleCheck,
    },
    {
      title: 'Blocked actions',
      count: records.filter((r) => r.status === 'blocked').length,
      icon: ShieldAlert,
    },
    {
      title: 'Pending approvals',
      count: records.filter((r) => r.status === 'pending').length,
      icon: Hourglass,
    },
    {
      title: 'Injection detections',
      count: records.filter((r) => r.findings.some((f) => f.source !== 'policy')).length,
      icon: ScanLine,
    },
  ]
  return (
    <div className="tg-security">
      <div className="tg-gauge" style={{ color }}>
        <svg viewBox="0 0 160 100" aria-hidden="true">
          <path
            d="M12 85 A68 68 0 0 1 148 85"
            pathLength="100"
            fill="none"
            stroke="currentColor"
            strokeWidth="8"
            opacity=".14"
          />
          <path
            className="tg-meter"
            d="M12 85 A68 68 0 0 1 148 85"
            pathLength="100"
            fill="none"
            stroke="currentColor"
            strokeWidth="8"
            strokeDasharray="100"
            strokeDashoffset={100 - risk}
          />
          <path
            d="M23 85 A57 57 0 0 1 137 85"
            pathLength="100"
            fill="none"
            stroke="currentColor"
            opacity=".56"
            strokeWidth="4"
            strokeDasharray=".52 3.46"
          />
        </svg>
        <div>
          <strong>{active ? risk : '—'}</strong>
          <span>{active ? active.level.toLowerCase() + ' risk' : 'Risk score'}</span>
        </div>
      </div>
      <div role="status" className={'tg-protected row' + (!online ? ' offline' : '')}>
        {online ? <ShieldCheck size={15} /> : <ShieldAlert size={15} />}
        {!online
          ? 'Gateway unavailable'
          : scanning
            ? 'Scanning request…'
            : active
              ? 'Scan complete'
              : 'Protection active'}
      </div>
      {active ? (
        <div className="tg-current">
          <div className="between">
            <div className="row">
              <ToolIcon name={active.tool} />
              {active.tool}
            </div>
            <span className="muted">{clock(active.createdAt)}</span>
          </div>
          <h4>{active.action}</h4>
          <p>{active.reason}</p>
          {!!active.findings.length && (
            <p className="tg-warning">{active.findings.map((f) => f.category).join(' · ')}</p>
          )}
          <button className="tg-focus" onClick={show}>
            View full details <ArrowRight size={14} />
          </button>
        </div>
      ) : (
        <p className="tg-quiet">Tool requests and risk scores will appear here as you chat.</p>
      )}
      <div className="tg-totals">
        {totals.map(({ title, count, icon: Icon }) => (
          <div key={title} className="between">
            <span className="row">
              <Icon size={15} />
              {title}
            </span>
            <b>{count}</b>
          </div>
        ))}
      </div>
      {records.length > 1 && (
        <div className="tg-scan-list">
          <h4>Request history</h4>
          {records.map((r) => (
            <button key={r.id} aria-pressed={active?.id === r.id} onClick={() => choose(r.id)}>
              <span>{r.action}</span>
              <small>
                {statusOf(r)} · {r.risk}/100
              </small>
            </button>
          ))}
        </div>
      )}
      <button className="btn" onClick={() => go('Audit Logs', active?.id)}>
        <History size={15} />
        Open audit log
      </button>
    </div>
  )
}

const contextHeaders = () => ({
  'X-ToolGuard-Context': location.pathname === '/demo' ? 'sandbox' : 'account',
})
async function deleteFile(id: string) {
  const response = await fetch('/api/files?id=' + encodeURIComponent(id), {
    method: 'DELETE',
    headers: contextHeaders(),
  })
  if (!response.ok) throw Error('Could not remove attachment.')
}

function transfer(file: File, xhr: XMLHttpRequest, progress: (value: number) => void) {
  return new Promise<Upload>((resolve, reject) => {
    xhr.open('POST', '/api/files')
    xhr.setRequestHeader('X-ToolGuard-Context', contextHeaders()['X-ToolGuard-Context'])
    xhr.responseType = 'json'
    xhr.setRequestHeader('X-File-Name', encodeURIComponent(file.name))
    xhr.setRequestHeader('Content-Type', 'application/octet-stream')
    xhr.upload.onprogress = (e) => {
      if (e.lengthComputable) progress(Math.floor((e.loaded / e.total) * 100))
    }
    xhr.onerror = () => reject(Error('Upload interrupted. Retry when connected.'))
    xhr.onabort = () => reject(Error('Upload cancelled.'))
    xhr.onload = () =>
      xhr.status === 201 && xhr.response?.id
        ? resolve(xhr.response)
        : reject(Error(xhr.response?.error || 'Document inspection failed.'))
    xhr.send(file)
  })
}

async function streamReply(
  command: (ChatCommand | { type: 'regenerate'; chatId: string; messageId: string }) & { model?: string },
  signal: AbortSignal,
  begin: (chatId: string, messageId: string, state: WorkspaceState) => void,
  update: (text: string) => void,
  onGenerating: () => void,
) {
  if (inBrowserDemo()) {
    const { workspace } = await import('./browser-demo')
    signal.throwIfAborted()
    const { chatId, message, snapshot } = workspace().reply(command)
    begin(chatId, message.id, snapshot)
    const parts = message.text.match(/[\s\S]{1,24}/gu) ?? []
    let text = ''
    for (const part of parts) {
      signal.throwIfAborted()
      text += part
      update(text)
      await new Promise((resolve) => setTimeout(resolve, 24))
    }
    return
  }
  const response = await fetch('/api/chat/stream', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...contextHeaders() },
    body: JSON.stringify(command),
    signal,
  })
  if (!response.ok || !response.body)
    throw Error((await response.json().catch(() => null))?.error || 'Unable to reach the gateway.')
  const reader = response.body.pipeThrough(new TextDecoderStream()).getReader()
  let line = '',
    text = '',
    started = false
  while (true) {
    const part = await reader.read()
    if (part.done) break
    const lines = (line + part.value).split('\n')
    line = lines.pop() || ''
    for (const raw of lines) {
      const packet = JSON.parse(raw)
      if (packet.error) throw Error(packet.error)
      if (packet.generating) onGenerating()
      if (packet.state) {
        begin(packet.chatId, packet.messageId, packet.state)
        started = true
      } else if (typeof packet.delta === 'string') {
        text += packet.delta
        update(text)
      }
    }
  }
  if (!started || line.trim()) throw Error('Connection closed. Check the audit log before trying again.')
}

export default function Chat({ state, run, go, initialId, refresh }: Props) {
  const { online, toast, user } = useApp()
  const browserDemo = demoOnly || (hosted && user.demo)
  const cloud = hosted && !user.demo
  const { agents, chats, preferences } = state
  const [current, setCurrent] = useState(tools.some((t) => t === initialId) ? '' : initialId || '')
  const [modal, show] = useState<Mode>(null)
  const [changing, edit] = useState<Conversation>()
  const [title, rename] = useState('')
  const [query, search] = useState('')
  const [filter, setFilter] = useState<'Recent' | 'Favorites'>('Recent')
  const [agentId, pickAgent] = useState(String(preferences.agent || ''))
  const [tool, pickTool] = useState<Tool | undefined>(
    tools.find((t) => t === initialId) ?? tools.find((t) => t === preferences.tool),
  )
  const [text, type] = useState('')
  const [selected, choose] = useState('')
  const [problem, warn] = useState('')
  const [requesting, submit] = useState(false)
  const [pending, waitFor] = useState('')
  const [generated, display] = useState('')
  const [inference, setInference] = useState<SelectedModel>('demo')
  const [model, selectModel] = useState<SelectedModel>(
    cloud ? gatewayModel : isLocalModel(preferences.model) ? preferences.model : 'demo',
  )
  const [status, setStatus] = useState<ModelStatus>()
  const modelAvailable = model === 'demo' || model === gatewayModel || status?.installed.includes(model)
  const checkModels = async () => {
    try {
      const r = await fetch('/api/chat/models', {
        method: 'POST',
        headers: contextHeaders(),
        cache: 'no-store',
        signal: AbortSignal.timeout(12000),
      })
      if (!r.ok) throw Error()
      setStatus(await r.json())
    } catch {
      setStatus({ online: false, installed: [] })
    }
  }
  useEffect(() => {
    if (hosted || demoOnly) return
    void checkModels()
    const timer = setInterval(() => {
      if (!document.hidden) void checkModels()
    }, 30000)
    return () => clearInterval(timer)
  }, [])
  const [live, render] = useState<{ id: string; answer: string; regenerated: boolean; stopped?: boolean }>()
  const [progress, report] = useState<number>()
  const [dragging, hover] = useState(false)
  const [upload, attach] = useState<Upload>()
  const [removing, setRemoving] = useState(false)
  const [copyId, copied] = useState('')
  const [collapsed, collapse] = useState(false)
  const [saving, save] = useState(false)
  const chat = chats.find((c) => c.id === current)
  const visible = chats.filter(
    (c) =>
      (filter === 'Recent' || c.favorite) &&
      [c.title, ...c.messages.map((m) => m.text)].some((t) =>
        t.toLowerCase().includes(query.trim().toLowerCase()),
      ),
  )
  const activeAgents = agents.filter((a) => a.status === 'active')
  const agent = activeAgents.find((a) => a.id === agentId) ?? activeAgents[0]
  const requestIds = new Set(chat?.messages.flatMap((m) => m.requestIds))
  const records = state.requests.filter((r) => requestIds.has(r.id))
  const active = records.find((r) => r.id === selected) ?? records[0]
  const blocked = requesting || progress !== undefined || saving || removing
  const composer = useRef<HTMLTextAreaElement>(null)
  const scroller = useRef<HTMLDivElement>(null)
  const picker = useRef<HTMLInputElement>(null)
  const abort = useRef<AbortController | null>(null)
  const transferRef = useRef<XMLHttpRequest | null>(null)
  const copyTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  const currentUpload = useRef<string>('')
  const drag = useRef(0)
  useEffect(() => {
    const selectedTool = tools.find((t) => t === initialId)
    if (selectedTool) pickTool(selectedTool)
    setCurrent(selectedTool ? '' : initialId || '')
    choose('')
  }, [initialId])
  useEffect(
    () => () => {
      abort.current?.abort()
      transferRef.current?.abort()
      clearTimeout(copyTimer.current)
      if (currentUpload.current) void deleteFile(currentUpload.current).catch(() => {})
    },
    [],
  )
  useEffect(() => {
    const region = scroller.current
    if (!region || (!chat && !pending)) return
    const reduce =
      region.closest('[data-reduced="true"]') || window.matchMedia('(prefers-reduced-motion: reduce)').matches
    region.scrollTo({ top: region.scrollHeight, behavior: reduce || requesting ? 'instant' : 'smooth' })
  }, [current, chat?.messages.length, live?.answer, pending, requesting, generated])
  useEffect(() => {
    const area = composer.current
    if (area) {
      area.style.height = 'auto'
      area.style.height = Math.min(130, Math.max(area.scrollHeight, 50)) + 'px'
    }
  }, [text])

  function reveal(c: Conversation, mode: 'rename' | 'delete' | 'options') {
    edit(c)
    rename(c.title)
    show(mode)
  }
  async function mutate(command: Parameters<Run>[0]) {
    if (saving) return
    save(true)
    try {
      await run(command)
      if (command.type === 'deleteChat' && current === command.id) setCurrent('')
      if (command.type !== 'editChat' || command.favorite === undefined) show(null)
    } catch {
      /* Shared command handler displays errors. */
    } finally {
      save(false)
    }
  }
  async function removeAttachment() {
    if (!upload) return true
    if (removing) return false
    setRemoving(true)
    try {
      await deleteFile(upload.id)
      attach(undefined)
      currentUpload.current = ''
      type((value) => (value === 'Inspect this document.' ? '' : value))
      return true
    } catch {
      warn('Could not remove the file. Retry before continuing.')
      return false
    } finally {
      setRemoving(false)
    }
  }
  async function open(id = '') {
    if (blocked) return
    if (!(await removeAttachment())) return
    setCurrent(id)
    show(null)
    warn('')
    choose('')
    type('')
    render(undefined)
    requestAnimationFrame(() => composer.current?.focus())
  }
  async function copy(id: string, answer: string) {
    try {
      await navigator.clipboard.writeText(answer)
      copied(id)
      clearTimeout(copyTimer.current)
      copyTimer.current = setTimeout(() => copied(''), 1800)
    } catch {
      toast('Clipboard access is unavailable. Select and copy the text manually.')
    }
  }
  async function uploadFile(file?: File) {
    if (browserDemo) return warn('File uploads require a signed-in workspace.')
    if (!file || blocked || transferRef.current) return
    if (upload) {
      warn('Remove the current attachment before adding another.')
      return
    }
    if (!file.size || file.size > 2 * 1024 * 1024) {
      warn('Choose a nonempty file up to 2 MiB.')
      return
    }
    const xhr = new XMLHttpRequest()
    transferRef.current = xhr
    report(0)
    warn('')
    try {
      const fileData = await transfer(file, xhr, report)
      currentUpload.current = fileData.id
      attach(fileData)
      pickTool(undefined)
      if (!text.trim()) type('Inspect this document.')
      composer.current?.focus()
    } catch (error) {
      warn(error instanceof Error ? error.message : 'Document inspection failed.')
    } finally {
      report(undefined)
      transferRef.current = null
    }
  }
  async function send(sample?: Sample, retryId?: string) {
    const instruction = sample?.prompt || text.trim() || (upload ? 'Inspect this document.' : '')
    if (blocked || abort.current || (!retryId && (!agent || !instruction))) return
    if (sample && upload) {
      warn('Send or remove the attached file before running a sample.')
      return
    }
    const origin = chat?.messages.find((m) => m.id === retryId)
    // Route known policy actions directly to inspection. The server also checks
    // ordinary chat for tool requests before it starts any model call.
    const policyOnly = cloud && (sample || upload || tool)
    const provider = retryId ? (origin?.generation?.model ?? 'demo') : policyOnly ? 'demo' : model
    let generating = isLocalModel(provider)
    setInference(generating ? provider : 'demo')
    display('')
    const base = retryId
      ? { type: 'regenerate' as const, chatId: current, messageId: retryId }
      : {
          type: 'chat' as const,
          chatId: chat?.id,
          agentId: agent.id,
          text: instruction,
          scenario: sample?.id,
          tool: sample || upload ? undefined : tool,
          uploadId: upload?.id,
        }
    const command = provider === 'demo' ? base : { ...base, model: provider }
    const controller = new AbortController()
    abort.current = controller
    submit(true)
    show(null)
    warn('')
    choose('')
    if (!retryId) waitFor(redact(instruction))
    let started = false
    try {
      await streamReply(
        command,
        controller.signal,
        (chatId, messageId, next) => {
          started = true
          if (refresh) refresh(next)
          else void run({ type: 'state' }).catch(() => {})
          setCurrent(chatId)
          waitFor('')
          if (!generating) render({ id: messageId, answer: '', regenerated: !!retryId })
          else {
            display('')
            render(undefined)
          }
          if (!retryId) {
            if (!sample) type('')
            if (upload) void removeAttachment()
          }
        },
        (answer) => (generating ? display(answer) : render((prev) => prev && { ...prev, answer })),
        () => {
          generating = true
          setInference(provider)
        },
      )
      if (!retryId) render(undefined)
    } catch (error) {
      if (started) render((prev) => prev && { ...prev, stopped: true })
      if (controller.signal.aborted)
        warn(
          generating
            ? 'Generation stopped. Completed gateway decisions remain in the audit log.'
            : 'Response stopped. The security decision is preserved in the audit log.',
        )
      else
        warn(error instanceof Error ? error.message : 'Request failed. Check the audit log before retrying.')
    } finally {
      waitFor('')
      display('')
      submit(false)
      abort.current = null
    }
  }

  const activity = (
    <SecurityActivity
      {...{ go, active, records, choose, online }}
      scanning={!!pending || progress !== undefined}
      show={() => show('details')}
    />
  )
  const history = (
    <div className="tg-history">
      <Magnetic action={() => void open()} cls="btn primary tg-new">
        <Plus size={17} />
        New Chat
      </Magnetic>
      <label className="tg-chat-search">
        <Search size={15} />
        <input
          type="search"
          value={query}
          aria-label="Search chats"
          placeholder="Search chats"
          onChange={(e) => search(e.target.value)}
        />
      </label>
      <Tabs tabs={['Recent', 'Favorites'] as const} value={filter} set={setFilter} />
      <div className="tg-history-list">
        {!visible.length && (
          <div className="tg-history-empty">
            <MessageCircle size={23} />
            <p>
              {query ? 'No matching chats' : filter === 'Favorites' ? 'No favorites yet' : 'No chats yet'}
            </p>
            <span>
              {query
                ? 'Try another search.'
                : filter === 'Favorites'
                  ? 'Tap the heart on a chat to save it.'
                  : 'Start a conversation to see it here.'}
            </span>
          </div>
        )}
        {visible.map((c) => (
          <div key={c.id} className={'tg-history-item' + (c.id === current ? ' selected' : '')}>
            <button
              className="tg-thread"
              title={c.title}
              disabled={blocked}
              aria-current={c.id === current ? 'true' : undefined}
              onClick={() => open(c.id)}
            >
              <span>{c.title}</span>
              <small>{ago(c.updatedAt)}</small>
            </button>
            <HeartButton
              on={c.favorite}
              action={() => void mutate({ type: 'editChat', id: c.id, favorite: !c.favorite })}
              disabled={blocked}
            />
            {modal === 'history' ? (
              <button
                className="icon"
                disabled={blocked}
                onClick={() => reveal(c, 'options')}
                aria-label={'Options for ' + c.title}
              >
                <Ellipsis size={16} />
              </button>
            ) : (
              <Menu label={'Options for ' + c.title} button={<Ellipsis size={16} />}>
                {(close) => (
                  <>
                    <button
                      disabled={blocked}
                      onClick={() => {
                        close()
                        reveal(c, 'rename')
                      }}
                    >
                      <PencilLine size={15} />
                      Rename chat
                    </button>
                    <button
                      disabled={blocked}
                      onClick={() => {
                        close()
                        reveal(c, 'delete')
                      }}
                    >
                      <Trash2 size={15} />
                      Delete chat
                    </button>
                  </>
                )}
              </Menu>
            )}
          </div>
        ))}
      </div>
      <button className="tg-chat-settings row" onClick={() => go('Settings')}>
        <Settings2 size={16} />
        Chat settings
        <ChevronRight size={14} />
      </button>
    </div>
  )

  const sampleButton = (item: Sample, full = false) => (
    <button
      key={item.id}
      className={'tg-sample' + (full ? ' full' : '')}
      disabled={blocked || !agent || !!upload}
      onClick={() => send(item)}
    >
      <item.icon size={18} />
      <span>
        {item.title}
        <small>{item.subtitle}</small>
      </span>
      {full && <ArrowRight size={16} />}
    </button>
  )
  const welcome = (
    <div className="tg-welcome">
      <div className="tg-spark">
        <Sparkles size={29} strokeWidth={1.6} />
      </div>
      <h1>How can I help?</h1>
      <p>
        {model === 'demo'
          ? 'Try a simulated task and see how ToolGuard checks each action.'
          : cloud
            ? 'Ask a question or attach a file for inspection. Tool actions are simulated.'
            : 'Chat on this computer in English or Tamil. Tool actions are simulated.'}
      </p>
      <div className="tg-samples">{samples.slice(0, 4).map((item) => sampleButton(item))}</div>
      <div className="row wrap">
        <button className="tg-focus" onClick={() => show('scenarios')}>
          All 7 scenarios <ArrowRight size={14} />
        </button>
        <button className="tg-focus" onClick={() => show('examples')}>
          {tool || 'Tool'} examples <ArrowRight size={14} />
        </button>
      </div>
    </div>
  )

  return (
    <div className="tg-chat-root">
      <div className={'tg-chat-grid' + (collapsed ? ' tg-hide-security' : '')}>
        <section className="panel tg-left" aria-label="Chat history">
          <h2 className="tg-side-heading">
            <MessageCircle size={17} />
            Conversations
          </h2>
          {history}
        </section>
        <section
          className="panel tg-center"
          aria-label="AI Chat"
          onDragOver={(e) => {
            if (e.dataTransfer.types.includes('Files')) e.preventDefault()
          }}
          onDragEnter={(e) => {
            if (e.dataTransfer.types.includes('Files')) {
              e.preventDefault()
              drag.current++
              if (!browserDemo) hover(true)
            }
          }}
          onDragLeave={() => {
            drag.current = Math.max(0, drag.current - 1)
            if (!drag.current) hover(false)
          }}
          onDrop={(e) => {
            e.preventDefault()
            drag.current = 0
            hover(false)
            if (e.dataTransfer.files.length === 1) void uploadFile(e.dataTransfer.files[0])
            else warn('Attach one file at a time.')
          }}
        >
          <div className="tg-heading">
            <button
              aria-label="Open chat history"
              className="icon tg-show-history"
              onClick={() => show('history')}
            >
              <PanelLeft size={17} />
            </button>
            <Menu
              label={(agent?.name || 'No agent') + ' · Select AI agent'}
              cls="tg-agent-select row"
              button={
                <>
                  {agent && <AgentIcon id={agent.id} />}
                  <span>{agent?.name || 'No agent'}</span>
                  <ChevronDown size={14} />
                </>
              }
            >
              {(close) => (
                <>
                  {agents.map((a) => (
                    <button
                      key={a.id}
                      disabled={a.status !== 'active' || blocked}
                      onClick={() => {
                        pickAgent(a.id)
                        pickTool(undefined)
                        close()
                      }}
                    >
                      <AgentIcon id={a.id} />
                      {a.name}
                      {a.status !== 'active' ? (
                        ' · ' + a.status
                      ) : a.id === agent?.id ? (
                        <Check size={14} />
                      ) : null}
                    </button>
                  ))}
                  <button
                    onClick={() => {
                      close()
                      go('AI Agents')
                    }}
                  >
                    <Settings2 size={15} />
                    Manage agents
                  </button>
                </>
              )}
            </Menu>
            {browserDemo ? (
              <small>Scripted demo</small>
            ) : cloud ? (
              <small>{modelName(gatewayModel)} · AI Gateway</small>
            ) : (
              <Menu
                label={modelName(model) + ' · Select model'}
                cls="tg-model row"
                button={
                  <>
                    <Bot size={15} />
                    <span>
                      {model === 'demo' ? (
                        <>
                          Demo<span className="tg-model-more"> model</span>
                        </>
                      ) : (
                        <>
                          <span className="tg-model-more">Qwen3 </span>
                          {model.slice(6).toUpperCase()}
                        </>
                      )}
                    </span>
                    <ChevronDown size={13} />
                  </>
                }
              >
                {(close) => (
                  <>
                    <small>
                      {status?.online
                        ? 'Ollama · Local connection'
                        : status
                          ? 'Ollama · Offline'
                          : 'Checking Ollama…'}
                    </small>
                    {(['demo', ...localModels] as const).map((id) => {
                      const available = id === 'demo' || status?.installed.includes(id)
                      return (
                        <button
                          key={id}
                          disabled={!available || blocked}
                          onClick={() => {
                            selectModel(id)
                            warn('')
                            close()
                            void run({ type: 'preferences', values: { model: id } }).catch(() =>
                              toast('Selection applies to this tab only.'),
                            )
                          }}
                        >
                          {model === id ? <Check size={15} /> : <Bot size={15} />}
                          {id === 'demo' ? 'Demo · Scripted' : modelName(id)}
                          {id !== 'demo' && (
                            <small>
                              {available ? 'Installed' : status?.online ? 'Not installed' : 'Unavailable'}
                            </small>
                          )}
                        </button>
                      )
                    })}
                    <button onClick={() => void checkModels()}>
                      <RefreshCw size={15} />
                      Refresh models
                    </button>
                  </>
                )}
              </Menu>
            )}
            <button
              className="icon tg-mobile-new"
              disabled={blocked}
              aria-label="New chat"
              onClick={() => open()}
            >
              <Plus size={17} />
            </button>
            <button
              className="icon tg-mobile-risk"
              aria-label="Open security activity"
              onClick={() => show('security')}
            >
              <ShieldCheck size={18} />
            </button>
            {collapsed && (
              <button
                className="icon tg-open-risk"
                aria-label="Show security activity"
                onClick={() => collapse(false)}
              >
                <PanelRight size={17} />
              </button>
            )}
          </div>
          <div
            className="tg-dialog"
            ref={scroller}
            tabIndex={0}
            role="log"
            aria-label="Messages"
            aria-busy={requesting}
          >
            {!chat && !pending ? (
              welcome
            ) : (
              <div className="tg-message-list">
                {chat?.messages.map((m) => {
                  const assistant = m.role === 'assistant'
                  const variation = live?.id === m.id ? live : undefined
                  const body = variation ? variation.answer : m.text
                  const related = m.requestIds.flatMap((id) => records.find((r) => r.id === id) ?? [])
                  const by = agents.find((a) => a.id === (m.agentId ?? related[0]?.agentId))
                  return (
                    <article key={m.id} className={assistant ? 'tg-reply' : 'tg-you'}>
                      {assistant && (
                        <div className="row tg-speaker">
                          {by ? <AgentIcon id={by.id} /> : <Sparkles size={16} />}
                          <strong>{by?.name || (m.generation ? 'AI assistant' : 'Demo agent')}</strong>
                          <time dateTime={m.timestamp}>{clock(m.timestamp)}</time>
                        </div>
                      )}
                      {m.attachment && (
                        <small className="row tg-file-tag">
                          <FileText size={14} />
                          {m.attachment}
                        </small>
                      )}
                      {m.generation && (
                        <p className="tg-note">
                          {modelName(m.generation.model)} ·{' '}
                          {m.generation.kind === 'security'
                            ? 'Gateway check before inference'
                            : m.generation.kind === 'tool'
                              ? 'Simulated tool · Gateway decision'
                              : m.generation.kind === 'rejected'
                                ? 'Proposal denied'
                                : m.replyTo
                                  ? 'Regenerated · No tools rerun'
                                  : cloud
                                    ? 'AI Gateway'
                                    : 'Local AI'}
                          {m.generation.outputTokens > 0 &&
                            ' · ' +
                              (m.generation.inputTokens + m.generation.outputTokens) +
                              ' tokens · ' +
                              m.generation.tokensPerSecond +
                              ' tok/s'}
                        </p>
                      )}
                      {variation?.regenerated && (
                        <p className="tg-note">Regenerated from saved results · No tools rerun</p>
                      )}
                      {assistant ? (
                        <div className="tg-markdown">
                          <Markdown
                            skipHtml
                            rehypePlugins={[highlight]}
                            components={{ img: () => null, a: ({ children }) => <span>{children}</span> }}
                          >
                            {body}
                          </Markdown>
                        </div>
                      ) : (
                        <p>{body}</p>
                      )}
                      {variation && requesting && <span className="tg-caret" />}
                      {variation?.stopped && (
                        <p className="tg-note">
                          Response stopped{' '}
                          <button onClick={() => render(undefined)}>Show saved response</button>
                        </p>
                      )}
                      {assistant && (
                        <>
                          <div className="tg-decisions">
                            {related.map((r) => (
                              <button
                                key={r.id}
                                className={'tg-decision ' + r.status}
                                disabled={requesting}
                                onClick={() => {
                                  if (r.status === 'pending') {
                                    go('Review Desk', r.id)
                                    return
                                  }
                                  choose(r.id)
                                  show('details')
                                }}
                              >
                                <ToolIcon name={r.tool} />
                                <span>
                                  <b>{r.action}</b>
                                  <small>
                                    {statusOf(r)} · Risk {r.risk}/100
                                    {r.status === 'pending' ? ' · Review request' : ''}
                                  </small>
                                </span>
                                <ChevronRight size={15} />
                              </button>
                            ))}
                          </div>
                          <div className="row tg-reply-actions">
                            <button
                              className="icon"
                              title="Copy response"
                              aria-label={copyId === m.id ? 'Copied' : 'Copy response'}
                              disabled={!!variation && requesting}
                              onClick={() => copy(m.id, body)}
                            >
                              {copyId === m.id ? <Check size={15} /> : <Copy size={15} />}
                            </button>
                            <button
                              className="icon"
                              title={
                                m.generation
                                  ? 'Regenerate with ' +
                                    modelName(m.generation.model) +
                                    ' without rerunning tools'
                                  : 'Regenerate response from saved results'
                              }
                              disabled={blocked}
                              aria-label="Regenerate response"
                              onClick={() => send(undefined, m.id)}
                            >
                              <RefreshCw size={15} />
                            </button>
                          </div>
                        </>
                      )}
                    </article>
                  )
                })}
                {(pending || (requesting && inference !== 'demo')) && (
                  <>
                    {pending && (
                      <div className="tg-you">
                        <p>{pending}</p>
                      </div>
                    )}
                    {generated ? (
                      <article className="tg-reply tg-generating">
                        <div className="row tg-speaker">
                          <Sparkles size={16} />
                          {modelName(inference)}
                        </div>
                        <p>
                          {generated}
                          <span className="tg-caret" />
                        </p>
                      </article>
                    ) : (
                      <div className="tg-wait" role="status">
                        <span className="row">
                          <ScanLine size={16} />
                          {inference === 'demo'
                            ? upload
                              ? 'Checking the document in ToolGuard…'
                              : 'Checking the request…'
                            : (cloud ? 'Generating with ' : 'Generating locally with ') +
                              modelName(inference) +
                              '…'}
                        </span>
                        <span className="skeleton" />
                        <span className="skeleton" />
                      </div>
                    )}
                  </>
                )}
              </div>
            )}
          </div>
          <div className="tg-bottom">
            {problem && (
              <div className="tg-problem row" role="alert">
                <CircleAlert size={16} />
                <span>{problem}</span>
                <button className="icon" aria-label="Dismiss" onClick={() => warn('')}>
                  <X size={15} />
                </button>
              </div>
            )}
            {!agent && (
              <button className="tg-focus" onClick={() => go('AI Agents')}>
                Enable an agent to start chatting <ArrowRight size={14} />
              </button>
            )}
            <div className="tg-composer">
              {progress !== undefined && (
                <div className="tg-file row" role="status">
                  <UploadCloud size={18} />
                  <span>
                    {progress < 100 ? 'Uploading ' + progress + '%' : 'Inspecting text…'}
                    <progress value={progress} max={100} />
                  </span>
                  <button
                    aria-label="Cancel upload"
                    className="icon"
                    onClick={() => transferRef.current?.abort()}
                  >
                    <X size={16} />
                  </button>
                </div>
              )}
              {upload && (
                <div className={'tg-file row' + (upload.findings.length ? ' warning' : '')}>
                  <button className="row" disabled={removing} onClick={() => show('preview')}>
                    <FileText size={18} />
                    <span>
                      <b>{upload.name}</b>
                      <small aria-live="polite">
                        {removing
                          ? 'Removing attachment…'
                          : (upload.findings.length ? upload.findings.length + ' findings' : 'No rules matched') +
                            ' · View inspected text'}
                      </small>
                    </span>
                  </button>
                  <button
                    className="icon"
                    aria-label="Remove attachment"
                    disabled={blocked}
                    onClick={() => void removeAttachment()}
                  >
                    <X size={15} />
                  </button>
                </div>
              )}
              <textarea
                rows={1}
                ref={composer}
                aria-label="Message"
                placeholder={'Message ' + (agent?.name || 'your agent') + '…'}
                maxLength={cloud && !upload ? 1600 : 4000}
                value={text}
                readOnly={requesting}
                onChange={(e) => type(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
                    e.preventDefault()
                    void send()
                  }
                }}
              />
              <div className="tg-actions row">
                <input
                  ref={picker}
                  type="file"
                  hidden
                  accept=".pdf,.txt,.docx,.csv,.json"
                  onChange={(e) => {
                    void uploadFile(e.target.files?.[0])
                    e.target.value = ''
                  }}
                />
                <button
                  className="icon"
                  disabled={browserDemo || blocked || !!upload}
                  aria-label="Attach file"
                  title={
                    browserDemo
                      ? demoOnly
                        ? 'File uploads require the local app'
                        : 'Sign in to upload files'
                      : 'Attach PDF, DOCX, TXT, JSON or CSV · 2 MiB max'
                  }
                  onClick={() => picker.current?.click()}
                >
                  <Paperclip size={17} />
                </button>
                {upload ? (
                  <span className="row tg-tool">
                    <FileSearch size={15} />
                    Files
                  </span>
                ) : (
                  <Menu
                    label={(tool || 'Auto') + ' · Select tool'}
                    cls="row tg-tool"
                    button={
                      <>
                        {tool ? <ToolIcon name={tool} /> : <Settings2 size={15} />}
                        {tool || 'Auto'}
                        <ChevronDown size={13} />
                      </>
                    }
                  >
                    {(close) => (
                      <>
                        <button
                          onClick={() => {
                            pickTool(undefined)
                            close()
                          }}
                        >
                          <Settings2 size={15} />
                          Auto{!tool && <Check size={14} />}
                        </button>
                        {tools.map((t) => {
                          const enabled = state.tools.includes(t) && agent?.tools.includes(t)
                          return (
                            <button
                              key={t}
                              disabled={!enabled || blocked}
                              onClick={() => {
                                pickTool(t)
                                close()
                              }}
                            >
                              <ToolIcon name={t} />
                              {t}
                              {tool === t && <Check size={14} />}
                              {!enabled && <small>Unavailable</small>}
                            </button>
                          )
                        })}
                      </>
                    )}
                  </Menu>
                )}
                <button
                  aria-label="Demo scenarios"
                  title="Demo scenarios"
                  className="tg-scenarios row"
                  onClick={() => show('scenarios')}
                  disabled={blocked || !!upload}
                >
                  <Sparkles size={15} />
                  <span>Scenarios</span>
                </button>
                {text.length > 3600 && <small>{4000 - text.length}</small>}
                {requesting ? (
                  <button
                    className="icon tg-send"
                    aria-label="Stop generation"
                    title="Stop response"
                    onClick={() => abort.current?.abort()}
                  >
                    <Square fill="currentColor" size={15} />
                  </button>
                ) : (
                  <button
                    aria-label="Send message"
                    title="Send message · Enter"
                    disabled={blocked || !agent || (!text.trim() && !upload)}
                    className="icon tg-send"
                    onClick={() => send()}
                  >
                    <ArrowUp size={20} />
                  </button>
                )}
              </div>
            </div>
            <p className="tg-privacy">
              <LockKeyhole size={12} />
              {cloud
                ? 'AI Gateway receives chat text · Files stay in ToolGuard · Simulated tools'
                : model === 'demo'
                  ? browserDemo
                    ? 'Simulated tools · Resets on refresh · Use sample data only'
                    : 'Local demo · Use synthetic data only'
                  : (modelAvailable
                      ? 'Ollama connected'
                      : !status
                        ? 'Checking Ollama…'
                        : status.online
                          ? 'Model missing'
                          : 'Ollama offline') + ' · Simulated tools'}
            </p>
          </div>
          {dragging && (
            <div className="tg-drop">
              <UploadCloud size={26} />
              Drop one test file here<span>PDF, DOCX, TXT, CSV or JSON · 2 MiB max</span>
            </div>
          )}
        </section>
        {!collapsed && (
          <section className="panel tg-right" aria-label="Security activity">
            <h2 className="tg-side-heading">
              <Activity size={17} />
              Security activity
              <button className="icon" onClick={() => collapse(true)} aria-label="Hide security activity">
                <PanelRight size={15} />
              </button>
            </h2>
            {activity}
          </section>
        )}
      </div>

      {modal === 'history' && (
        <Modal title="Conversations" close={() => show(null)}>
          {history}
        </Modal>
      )}
      {modal === 'security' && (
        <Modal title="Security activity" close={() => show(null)}>
          {activity}
        </Modal>
      )}
      {modal === 'details' && active && <RequestDetails r={active} go={go} close={() => show(null)} />}
      {modal === 'scenarios' && (
        <Modal title="Demo scenarios" close={() => show(null)}>
          <p className="muted">
            {upload
              ? 'Send or remove your attachment before starting a scenario.'
              : 'Select a task to send a sample prompt. All tools use simulated data.'}
          </p>
          <button className="btn" onClick={() => show('examples')}>
            Browse tool examples
          </button>
          <div className="tg-all">{samples.map((item) => sampleButton(item, true))}</div>
        </Modal>
      )}
      {modal === 'examples' && (
        <Modal title={(tool || 'Tool') + ' examples'} close={() => show(null)}>
          <p className="muted">
            {upload || text.trim()
              ? 'Clear the message and remove attachments before inserting an example.'
              : 'Choose a sample to place in the composer. Review it before sending. Workspace rules still apply.'}
          </p>
          <div className="tg-all">
            {operations
              .filter((op) => !tool || tool === op.tool)
              .map((op) => (
                <button
                  className="tg-sample full"
                  key={op.id}
                  disabled={
                    blocked ||
                    !!upload ||
                    !!text.trim() ||
                    !agent ||
                    !state.tools.includes(op.tool) ||
                    !agent.tools.includes(op.tool)
                  }
                  onClick={() => {
                    type(op.example)
                    pickTool(op.tool)
                    show(null)
                    requestAnimationFrame(() => composer.current?.focus())
                  }}
                >
                  <ToolIcon name={op.tool} />
                  <span>
                    {op.label}
                    {op.review ? ' · Approval required' : ''}
                    <small>{op.example}</small>
                  </span>
                  <ArrowRight size={16} />
                </button>
              ))}
          </div>
        </Modal>
      )}
      {modal === 'preview' && upload && (
        <Modal title="Inspected text" close={() => show(null)} wide>
          <div className="tg-details">
            <h3>{upload.name}</h3>
            <p>
              {upload.format.toUpperCase()} ·{' '}
              {upload.size < 1024 ? upload.size + ' bytes' : (upload.size / 1024).toFixed(1) + ' KiB'} ·{' '}
              {upload.characters.toLocaleString()} characters
            </p>
            {upload.findings.length ? (
              upload.findings.map((f) => (
                <article key={f.id}>
                  <b>
                    {f.category} · {f.severity}
                  </b>
                  <p>
                    {f.reason} {f.recommendation}
                  </p>
                </article>
              ))
            ) : (
              <p>No injection rule matched. Text inspection cannot verify that a document is safe.</p>
            )}
            <p>Only the extracted text below was checked. Images and embedded resources were not scanned.</p>
            <pre>{upload.text}</pre>
          </div>
          <button className="btn" onClick={() => show(null)}>
            Back to chat
          </button>
        </Modal>
      )}
      {modal === 'options' && changing && (
        <Modal title="Conversation options" close={() => show('history')}>
          <p className="tg-delete-copy">{changing.title}</p>
          <button className="btn" disabled={blocked} onClick={() => reveal(changing, 'rename')}>
            <PencilLine />
            Rename chat
          </button>
          <button className="btn danger" disabled={blocked} onClick={() => reveal(changing, 'delete')}>
            <Trash2 />
            Delete chat
          </button>
        </Modal>
      )}
      {modal === 'rename' && changing && (
        <Modal title="Rename chat" close={() => show(null)}>
          <form
            className="stack"
            onSubmit={(e) => {
              e.preventDefault()
              if (title.trim()) void mutate({ type: 'editChat', id: changing.id, title: title.trim() })
            }}
          >
            <input
              aria-label="Chat title"
              value={title}
              required
              maxLength={64}
              onChange={(e) => rename(e.target.value)}
            />
            <button className="btn primary" type="submit" disabled={!title.trim() || saving}>
              {saving ? 'Saving…' : 'Save title'}
            </button>
          </form>
        </Modal>
      )}
      {modal === 'delete' && changing && (
        <Modal title="Delete chat?" close={() => show(null)}>
          <p className="tg-delete-copy">
            Delete “{changing.title}” and cancel its pending approvals? Audit records remain available. This
            cannot be undone.
          </p>
          <div className="row">
            <button className="btn" onClick={() => show(null)}>
              Cancel
            </button>
            <button
              className="btn danger"
              disabled={saving}
              onClick={() => mutate({ type: 'deleteChat', id: changing.id })}
            >
              {saving ? 'Deleting…' : 'Delete chat'}
            </button>
          </div>
        </Modal>
      )}
    </div>
  )
}
