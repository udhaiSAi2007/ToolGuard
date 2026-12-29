'use client'
import { InstallButton } from './Pwa'
import { useState, useEffect, useRef } from 'react'
import { motion, MotionConfig } from 'motion/react'
import {
  PanelLeftClose,
  PanelLeftOpen,
  ChevronsUpDown,
  Layers,
  LayoutGrid,
  ClipboardCheck,
  MessagesSquare,
  ScanLine,
  ScrollText,
  Bot,
  Boxes,
  Wallet,
  ShieldEllipsis,
  Settings,
  LogOut,
  Search,
  Bell,
  Sparkles,
  ChevronRight,
  Menu as MenuIcon,
  Building2,
  Check,
  ChevronDown,
  X,
} from 'lucide-react'
import { Brand, Context, useApp, Menu, Magnetic, Modal } from './Ui'
import type { Actor, Command, WorkspaceState } from '../../packages/core/types'
import { notifications } from '../../packages/core/activity'
import { Review } from './Review'
import Chat from './Chat'
import { Manage, Monitor, Usage } from './Manage'
import SettingsView from './Settings'
import { browserDemo, hosted, inBrowserDemo } from './mode'
const pages = [
  ['Overview', LayoutGrid, 'Monitor the decisions your agents make.'],
  ['Review Desk', ClipboardCheck, 'Review and resolve tool requests from your AI agents.'],
  ['Approval Queue', Layers, 'Authorize a specific request once, or reject it.'],
  ['AI Chat', MessagesSquare, ''],
  ['Security Events', ScanLine, 'Explore security findings across your workspace.'],
  ['Audit Logs', ScrollText, 'Follow every decision from request to execution.'],
  ['AI Agents', Bot, 'Set permissions and limits for each agent.'],
  ['Connected Tools', Boxes, 'Control access to simulated adapters. No live accounts are connected.'],
  ['Usage and Budgets', Wallet, 'Estimated token usage and simulated spend. No charges apply.'],
  ['Security Policies', ShieldEllipsis, 'Define workspace rules and assign them to agents.'],
  ['Settings', Settings, 'Manage your account and workspace preferences.'],
] as const
const desk = 'Review Desk'
async function post(body: Command | { type: 'demo' | 'me' | 'exit' }) {
  if (inBrowserDemo()) {
    const demo = await import('./browser-demo')
    if (body.type === 'exit') return demo.endDemo()
    if (body.type === 'demo') return
    if (body.type === 'me') return demo.workspace().user()
    return demo.workspace().apply(body as Command)
  }
  const res = await fetch('/api/workspace', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-ToolGuard-Context': location.pathname === '/demo' ? 'sandbox' : 'account',
    },
    body: JSON.stringify(body),
  })
  if (res.status === 401) {
    location.replace(location.pathname === '/demo' ? '/demo' : '/login')
    throw Error('Session expired')
  }
  const data = await res.json()
  if (!res.ok) throw Error(data.error || 'Service unavailable')
  return data
}
function Finder({ close }: { close: () => void }) {
  const { state: s, go } = useApp(),
    [q, set] = useState(''),
    [idx, focus] = useState(0)
  const items = [
    ...pages.map(([p]) => [p, 'Page', '', p]),
    ...s.chats.map((c) => [c.title, 'AI Chat', c.id, 'AI Chat', c.messages.map((m) => m.text).join(' ')]),
    ...s.agents.map((a) => [a.name, 'AI Agents', a.id, 'AI Agents']),
    ...s.tools.map((t) => [t, 'Tool', t, 'Connected Tools']),
    ...s.policies.map((p) => [p.name, 'Policy', p.id, 'Security Policies']),
    ...s.requests.map((r) => [
      r.action,
      r.status,
      r.id,
      r.status === 'pending' ? desk : 'Security Events',
      r.reason + ' ' + r.tool,
    ]),
    ...s.audit.map((a) => [a.event, 'Audit Logs', a.id, 'Audit Logs', a.detail]),
  ]
    .filter((a) => a.join(' ').toLowerCase().includes(q.toLowerCase()))
    .slice(0, 40)
  function choose(i: number) {
    if (items[i]) {
      close()
      go(items[i][3], items[i][2])
    }
  }
  return (
    <Modal title="Search workspace" close={close} wide>
      <div className="row searchField">
        <Search />
        <input
          autoFocus
          placeholder="Search chats, requests, agents, policies…"
          value={q}
          aria-label="Search workspace"
          onChange={(e) => {
            set(e.target.value)
            focus(0)
          }}
          onKeyDown={(e) => {
            if (e.key === 'Enter') choose(idx)
            if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
              e.preventDefault()
              const next = Math.max(0, Math.min(items.length - 1, idx + (e.key === 'ArrowDown' ? 1 : -1)))
              focus(next)
              document.getElementById('hit' + next)?.scrollIntoView({ block: 'nearest' })
            }
          }}
        />
      </div>
      <div className="hits">
        {items.map(([title, kind], i) => (
          <button id={'hit' + i} className={i === idx ? 'current' : ''} key={i} onClick={() => choose(i)}>
            <span className="truncate">{title}</span>
            <small>{kind}</small>
          </button>
        ))}
        {!items.length && <p>No matches in this workspace.</p>}
      </div>
    </Modal>
  )
}
function Shell({
  page,
  target,
  refresh,
}: {
  page: string
  target?: string
  refresh: (s: WorkspaceState) => void
}) {
  const { state: s, user, go, run, logout, online } = useApp()
  const [drawer, open] = useState(false),
    [finder, find] = useState(false)
  const collapsed = !!s.preferences.collapsed,
    pending = s.requests.filter((r) => r.status === 'pending').length
  useEffect(() => {
    const handle = (e: KeyboardEvent) => {
      if (e.key === 'Escape') open(false)
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        find(true)
      }
    }
    window.addEventListener('keydown', handle)
    return () => window.removeEventListener('keydown', handle)
  }, [])
  const initials = String(
    s.preferences.avatar ||
      user.name
        .split(' ')
        .map((n) => n[0])
        .join('')
        .slice(0, 2),
  ).toUpperCase()
  const profile = user.image?.startsWith('data:image/webp;base64,') ? (
    <img className="avatar" src={user.image} alt="Your profile" />
  ) : (
    <span className="avatar">{initials}</span>
  )
  const group =
    page === 'Settings' ? 'Account' : pages.findIndex(([p]) => p === page) < 6 ? 'Workspace' : 'Management'
  return (
    <div
      className={'shell ' + (collapsed ? 'compact ' : '') + (drawer ? 'opened' : '')}
      data-reduced={!!s.preferences.reduced}
      data-opaque={!!s.preferences.opaque}
      style={
        {
          '--opacity': Number(s.preferences.glass ?? 65) / 100,
          '--duration': Number(s.preferences.intensity ?? 100) * 0.002 + 's',
        } as React.CSSProperties
      }
    >
      <a className="skip" href="#content">
        Skip to content
      </a>
      {drawer && <button className="scrim" aria-label="Close navigation" onClick={() => open(false)} />}
      <aside>
        <div className="brandline between">
          <Brand />
          <button
            className="icon desktop"
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            onClick={() =>
              run({
                type: 'preferences',
                values: { collapsed: !collapsed },
              }).catch(() => {})
            }
          >
            {collapsed ? <PanelLeftOpen /> : <PanelLeftClose />}
          </button>
          <button className="icon mobile" aria-label="Close menu" onClick={() => open(false)}>
            <X />
          </button>
        </div>
        <Menu
          label={
            user.demo
              ? 'Acme Studio Demo workspace · Select workspace'
              : 'My workspace Personal workspace · Select workspace'
          }
          cls="workspace"
          button={
            <>
              <span className="workspaceIcon">
                <Building2 size={17} />
              </span>
              <span className="stack">
                <b>{user.demo ? 'Acme Studio' : 'My workspace'}</b>{' '}
                <small>
                  {browserDemo || (hosted && user.demo)
                    ? 'Resets on refresh'
                    : user.demo
                      ? 'Demo workspace'
                      : 'Personal workspace'}
                </small>
              </span>
              <ChevronsUpDown size={15} />
            </>
          }
        >
          {(close) => (
            <>
              <button onClick={close}>
                <Check />
                {user.demo ? 'Acme Studio · Demo' : 'My workspace'}
              </button>
              <button
                onClick={() => {
                  close()
                  go('Settings')
                }}
              >
                Workspace settings
              </button>
              {!user.demo && <a href="/demo">Try isolated demo</a>}
              {user.demo && !browserDemo && <a href="/desk">Open personal workspace</a>}
            </>
          )}
        </Menu>
        <span id="totalPending" hidden>
          {pending} pending
        </span>
        <nav>
          {pages.map(([p, Icon], i) => (
            <div key={p}>
              {[0, 6, 10].includes(i) && (
                <div className="groupLabel">{i === 0 ? 'Workspace' : i === 6 ? 'Management' : 'Account'}</div>
              )}
              <button
                aria-describedby={i === 2 ? 'totalPending' : undefined}
                aria-label={collapsed ? p : undefined}
                aria-current={page === p ? 'page' : undefined}
                title={p}
                onClick={() => {
                  go(p)
                  open(false)
                }}
              >
                {page === p && (
                  <motion.span className="pill" layoutId="nav" transition={{ duration: 0.23 }} />
                )}
                <Icon />
                <span>{p}</span>
                {i === 2 && pending > 0 && (
                  <b aria-hidden="true" className="count">
                    {' '}
                    {pending}
                  </b>
                )}
                {i === 4 && s.unread > 0 && <i className="dot" />}
              </button>
            </div>
          ))}
        </nav>
        <InstallButton />
        <div className="sideFoot">
          <button
            className="row"
            title="Account settings"
            onClick={() => {
              go('Settings')
              open(false)
            }}
          >
            {profile}
            <span>
              <b>{user.name}</b>
              <small>{user.demo ? 'Demo admin' : 'Workspace owner'}</small>
            </span>
          </button>
          <button className="icon" aria-label="Log out" title="Log out" onClick={logout}>
            <LogOut />
          </button>
        </div>
      </aside>
      <main>
        <header className="topbar between">
          <div className="row crumb">
            <button className="icon mobile" aria-label="Open menu" onClick={() => open(true)}>
              <MenuIcon />
            </button>
            <span>{group}</span>
            <ChevronRight size={14} />
            <b>{page}</b>
          </div>
          <div className="row topactions">
            <button
              className="find row"
              onClick={() => find(true)}
              aria-label="Search... Ctrl K · Global search"
            >
              <Search size={16} />
              <span>Search...</span>
              <kbd>Ctrl K</kbd>
            </button>
            <Menu
              cls="icon bell"
              label="Notifications"
              button={
                <>
                  <Bell />
                  {s.unread > 0 && <i className="dot" />}
                </>
              }
            >
              {(close) => (
                <>
                  <b>{s.unread} unread alerts</b>
                  {notifications(s)
                    .slice(0, 5)
                    .map((event) => {
                      const r = s.requests.find((x) => x.id === event.requestId)
                      const review = r?.status === 'pending' && event.event === 'Approval requested'
                      return (
                        <button
                          key={event.id}
                          onClick={() => {
                            close()
                            if (review) go(desk, r.id)
                            else go('Audit Logs', event.id)
                          }}
                        >
                          {event.event === 'Request evaluated' ? 'Blocked' : event.event}
                          <small>{r?.action ?? 'Workspace'}</small>
                        </button>
                      )
                    })}
                  <button
                    onClick={() => {
                      close()
                      run({ type: 'markRead' }).catch(() => {})
                    }}
                  >
                    Mark all as read
                  </button>
                </>
              )}
            </Menu>
            <button className="icon topSettings" aria-label="Open settings" onClick={() => go('Settings')}>
              <Settings />
            </button>
            <Menu
              cls="row profileMenu"
              label={initials + ' · Profile'}
              button={
                <>
                  {profile}
                  <ChevronDown size={14} />
                </>
              }
            >
              {(close) => (
                <>
                  <b>{user.name}</b>
                  <button
                    onClick={() => {
                      close()
                      go('Settings')
                    }}
                  >
                    Settings
                  </button>
                  <button onClick={logout}>Log out</button>
                </>
              )}
            </Menu>
            <Magnetic action={() => go('AI Chat')}>
              <Sparkles />
              Ask AI
            </Magnetic>
          </div>
        </header>
        <div
          className={'main-content ' + (page === 'AI Chat' ? 'chatPage' : '')}
          id="content"
          key={page}
          tabIndex={-1}
        >
          {page === 'AI Chat' ? (
            <Chat state={s} run={run} go={go} initialId={target} refresh={refresh} />
          ) : (
            <div className="pageContent appear">
              <div className="pagehead between">
                <div>
                  <h1>{page}</h1>
                  <p>{pages.find(([p]) => page === p)?.[2]}</p>
                </div>
                <div className="row headActions">
                  <span className={'status ' + (!online ? 'offline' : '')}>
                    <i className="dot" />
                    {online ? 'Connected' : 'Reconnecting'}
                    <span> · Simulation</span>
                  </span>
                  {page === desk && (
                    <button className="btn" onClick={() => go('Usage and Budgets')}>
                      <Wallet />
                      Usage and Budgets
                    </button>
                  )}
                </div>
              </div>
              {[desk, 'Approval Queue'].includes(page) ? (
                <Review initialId={target} queueOnly={page !== desk} />
              ) : page === 'Settings' ? (
                <SettingsView />
              ) : page === 'Usage and Budgets' ? (
                <Usage />
              ) : ['Overview', 'Security Events', 'Audit Logs'].includes(page) ? (
                <Monitor key={target} page={page} initial={target} />
              ) : (
                <Manage key={target} page={page} initial={target} />
              )}
            </div>
          )}
        </div>
        <div role="navigation" aria-label="Quick access" className="phone-tabs">
          {(
            [
              ['Review Desk', 'Desk'],
              ['Approval Queue', 'Queue'],
              ['AI Chat', 'Chat'],
              ['Security Events', 'Events'],
              ['Settings', 'Settings'],
            ] as const
          ).map(([name, label]) => {
            const Icon = pages.find(([title]) => title === name)![1]
            return (
              <button key={name} aria-current={page === name ? 'page' : undefined} onClick={() => go(name)}>
                <Icon size={21} />
                {label}
              </button>
            )
          })}
        </div>
      </main>
      {finder && <Finder close={() => find(false)} />}
    </div>
  )
}
export default function Desk({ demo = false }: { demo?: boolean }) {
  const [user, setUser] = useState<Actor & { image?: string | null }>(),
    [s, set] = useState<WorkspaceState>(),
    [page, navigate] = useState(desk),
    [target, select] = useState<string>(),
    [online, connect] = useState(true),
    [msg, notify] = useState('')
  const gen = useRef(0),
    timer = useRef<ReturnType<typeof setTimeout> | null>(null)
  function toast(t: string) {
    if (timer.current) clearTimeout(timer.current)
    notify(t)
    timer.current = setTimeout(() => notify(''), 4000)
  }
  function refresh(data: WorkspaceState) {
    gen.current++
    set(data)
    connect(true)
  }
  async function run(c: Command): Promise<WorkspaceState> {
    gen.current++
    try {
      const data = await post(c)
      refresh(data)
      return data
    } catch (e) {
      toast((e as Error).message)
      throw e
    }
  }
  function go(p: string, id?: string) {
    navigate(p)
    select(id)
    location.hash = encodeURIComponent(p) + (id ? '/' + encodeURIComponent(id) : '')
  }
  useEffect(() => {
    let ready = false,
      stop = false,
      timeout: ReturnType<typeof setTimeout>
    function restore() {
      const [p, id] = location.hash
        .slice(1)
        .split('/')
        .map((part) => {
          try {
            return decodeURIComponent(part)
          } catch {
            return ''
          }
        })
      navigate(pages.some(([v]) => v === p) ? p : desk)
      select(id)
    }
    restore()
    window.addEventListener('hashchange', restore)
    async function poll(first = false) {
      try {
        if (first) {
          if (demo) await post({ type: 'demo' })
          if (stop) return
          setUser(await post({ type: 'me' }))
          ready = true
        }
        const key = gen.current,
          data = await post({ type: 'state' })
        if (!stop && key === gen.current) {
          set(data)
          connect(true)
        }
      } catch {
        if (!stop) connect(false)
      }
      if (!stop)
        timeout = setTimeout(() => poll(!ready), hosted && !demo ? (document.hidden ? 60000 : 15000) : 5000)
    }
    void poll(true)
    return () => {
      stop = true
      clearTimeout(timeout)
      window.removeEventListener('hashchange', restore)
    }
  }, [demo])
  async function logout() {
    if (!user?.demo)
      await fetch('/api/auth/sign-out', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: '{}',
      })
    if (!hosted || user?.demo) await post({ type: 'exit' })
    location.assign('/')
  }
  useEffect(() => {
    document.documentElement.dataset.reduced = String(!!s?.preferences.reduced)
    document.title = page + ' · ToolGuard'
  }, [page, s?.preferences.reduced])
  if (!s || !user)
    return (
      <div className="wait">
        <Brand />
        {online ? (
          <>
            <div className="skeleton" />
            <div className="skeleton" />
            <div className="skeleton" />
          </>
        ) : (
          <>
            <p>
              {hosted && !demo
                ? 'Could not open your workspace. Try signing in again.'
                : browserDemo
                  ? 'Could not start the browser demo. Reload to try again.'
                  : 'The workspace could not connect. Check the local gateway.'}
            </p>
            <button className="btn" onClick={() => location.reload()}>
              Retry
            </button>
            <a href="/">Back home</a>
          </>
        )}
      </div>
    )
  return (
    <MotionConfig reducedMotion={s.preferences.reduced ? 'always' : 'user'}>
      <Context.Provider value={{ state: s, user, go, run, online, toast, logout }}>
        <Shell page={page} target={target} refresh={refresh} />
        <div role="status" className={msg ? 'toast' : ''}>
          {msg}
        </div>
      </Context.Provider>
    </MotionConfig>
  )
}
