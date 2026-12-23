'use client'
import React, { useEffect, useRef, useState, useId, createContext, useContext } from 'react'
import { motion } from 'motion/react'
import {
  autoUpdate,
  flip,
  offset,
  shift,
  useFloating,
  useClick,
  useDismiss,
  useInteractions,
  FloatingPortal,
  FloatingFocusManager,
} from '@floating-ui/react'
import * as Dialog from '@radix-ui/react-dialog'
import {
  X,
  Check,
  LoaderCircle,
  Orbit,
  Flower,
  Boxes,
  Hexagon,
  Globe,
  Folder,
  Database,
  SquareTerminal,
  Webhook,
  ShieldCheck,
} from 'lucide-react'
import type { Actor, Command, WorkspaceState, RequestRecord } from '../../packages/core/types'
export type Run = (command: Command) => Promise<WorkspaceState>
export type Go = (name: string, id?: string) => void
export const Context = createContext<{
  state: WorkspaceState
  user: Actor & { twoFactorEnabled?: boolean; image?: string | null }
  run: Run
  go: Go
  toast: (s: string) => void
  online: boolean
  logout: () => void
}>(null!)
export const useApp = () => useContext(Context)
export function Brand() {
  return (
    <a href="/" className="brand row" aria-label="ToolGuard home">
      <svg viewBox="0 0 40 44" width="31" height="35" aria-hidden>
        <path fill="var(--mint)" d="M20 0 39 7v12q-1 15-19 25Q1 34 1 19V7z" />
        <path fill="#103126" d="M8 12 20 7l12 5v5l-9-3v19l-3 3-3-3V14l-9 3z" />
      </svg>
      <strong>ToolGuard</strong>
    </a>
  )
}
export function AgentIcon({ id }: { id: string }) {
  const { state } = useApp(),
    i =
      Math.max(
        0,
        state.agents.findIndex((a) => a.id === id),
      ) % 4,
    Icon = [Orbit, Flower, Boxes, Hexagon][i]
  return (
    <span className={'agenticon a' + i}>
      <Icon size={18} />
    </span>
  )
}
export function ToolIcon({ name }: { name: string }) {
  const Icon = (
    { Browser: Globe, Files: Folder, Database, Terminal: SquareTerminal, API: Webhook } as Record<
      string,
      typeof Globe
    >
  )[name]
  return Icon ? (
    <Icon size={16} />
  ) : (
    <svg width="16" height="14" viewBox="0 0 22 17" aria-label="Gmail">
      <path fill="#4285f4" d="M0 3h5v14H1l-1-1z" />
      <path fill="#34a853" d="M17 3h5v13l-1 1h-4z" />
      <path fill="#ea4335" d="M0 5V2L3 0l8 6 8-6 3 2v3l-11 8z" />
      <path fill="#fbbc04" d="m17 2 2-2q3-1 3 2v3l-5 4z" />
    </svg>
  )
}
export function Modal({
  title,
  close,
  children,
  wide = false,
  drawer = false,
}: {
  title: string
  close: () => void
  children: React.ReactNode
  wide?: boolean
  drawer?: boolean
}) {
  return (
    <Dialog.Root
      open
      onOpenChange={(v) => {
        if (!v) close()
      }}
    >
      <Dialog.Portal>
        <Dialog.Overlay className="overlay" />
        <Dialog.Content
          aria-describedby={undefined}
          className={'modal stack ' + (drawer ? 'drawer' : wide ? 'wide' : '')}
        >
          <div className="between">
            <Dialog.Title>{title}</Dialog.Title>
            <Dialog.Close className="icon" aria-label="Close">
              <X />
            </Dialog.Close>
          </div>
          {children}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}
export function Menu({
  label,
  button,
  children,
  cls = 'icon',
}: {
  label: string
  button: React.ReactNode
  children: (close: () => void) => React.ReactNode
  cls?: string
}) {
  const [open, set] = useState(false)
  const { refs, floatingStyles, context, placement } = useFloating({
    open,
    onOpenChange: set,
    placement: 'bottom-end',
    middleware: [offset(7), flip(), shift({ padding: 12 })],
    whileElementsMounted: autoUpdate,
  })
  const { getReferenceProps, getFloatingProps } = useInteractions([useClick(context), useDismiss(context)])
  return (
    <>
      <button
        ref={refs.setReference}
        title={label}
        aria-label={cls === 'workspace' ? undefined : label}
        aria-expanded={open}
        className={cls}
        {...getReferenceProps()}
      >
        {button}
      </button>
      {open && (
        <FloatingPortal>
          <FloatingFocusManager context={context} modal={false}>
            <div ref={refs.setFloating} style={{ ...floatingStyles, zIndex: 50 }} {...getFloatingProps()}>
              <div
                style={{ transformOrigin: placement.startsWith('top') ? 'bottom right' : 'top right' }}
                className="popover"
              >
                {children(() => set(false))}
              </div>
            </div>
          </FloatingFocusManager>
        </FloatingPortal>
      )}
    </>
  )
}
export function Tabs<T extends string>({
  tabs,
  value,
  set,
}: {
  tabs: readonly T[]
  value: T
  set: (value: T) => void
}) {
  const uid = useId()
  return (
    <div
      className="tabs"
      role="group"
      onKeyDown={(e) => {
        if (['ArrowRight', 'ArrowLeft'].includes(e.key)) {
          e.preventDefault()
          const i = (tabs.indexOf(value) + (e.key === 'ArrowLeft' ? -1 : 1) + tabs.length) % tabs.length
          set(tabs[i])
          e.currentTarget.querySelectorAll('button')[i]?.focus()
        }
      }}
    >
      {tabs.map((t) => (
        <button key={t} aria-pressed={t === value} onClick={() => set(t)}>
          {t === value && (
            <motion.span
              className="pill"
              layoutId={uid}
              transition={{ type: 'spring', bounce: 0.1, duration: 0.32 }}
            />
          )}
          <span>{t}</span>
        </button>
      ))}
    </div>
  )
}
export function Toggle({
  label,
  on,
  change,
}: {
  label: string
  on: boolean
  change: (v: boolean) => Promise<unknown> | void
}) {
  const [saving, set] = useState(false)
  return (
    <button
      type="button"
      role="switch"
      aria-label={label}
      aria-checked={saving ? !on : on}
      className="toggle"
      disabled={saving}
      onClick={async () => {
        set(true)
        try {
          await change(!on)
        } catch {
        } finally {
          set(false)
        }
      }}
    >
      <span />
    </button>
  )
}
export function Magnetic({
  children,
  action,
  cls = 'btn primary',
}: {
  children: React.ReactNode
  action: () => void
  cls?: string
}) {
  return (
    <button
      className={cls + ' magnet'}
      onClick={action}
      onPointerMove={(e) => {
        if (e.pointerType !== 'mouse') return
        const r = e.currentTarget.getBoundingClientRect()
        e.currentTarget.style.transform =
          'translate(' +
          ((e.clientX - r.x) / r.width - 0.5) * 5 +
          'px,' +
          ((e.clientY - r.y) / r.height - 0.5) * 5 +
          'px)'
      }}
      onPointerLeave={(e) => (e.currentTarget.style.transform = '')}
    >
      {children}
    </button>
  )
}
export function Submit({ label, status }: { label: string; status: string }) {
  return (
    <button type="submit" className="btn primary" disabled={status === 'saving' || status === 'success'}>
      {status === 'saving' ? (
        <>
          <LoaderCircle className="spin" />
          Working…
        </>
      ) : status === 'success' ? (
        <>
          <Check />
          Done
        </>
      ) : (
        label
      )}
    </button>
  )
}
export function Hold({
  label = 'Hold to Approve',
  doIt,
  danger = false,
}: {
  label?: string
  doIt: () => Promise<unknown>
  danger?: boolean
}) {
  const [holding, set] = useState(false),
    [prompt, show] = useState(false),
    [busy, lock] = useState(false),
    start = useRef(0),
    timer = useRef<ReturnType<typeof setTimeout> | null>(null)
  function cancel() {
    if (timer.current) clearTimeout(timer.current)
    timer.current = null
    set(false)
  }
  async function execute() {
    cancel()
    show(false)
    if (busy) return
    lock(true)
    try {
      await doIt()
    } catch {
    } finally {
      lock(false)
    }
  }
  useEffect(() => {
    function stop(e: KeyboardEvent) {
      if (e.key === 'Escape') cancel()
    }
    window.addEventListener('blur', cancel)
    window.addEventListener('keydown', stop)
    document.addEventListener('visibilitychange', cancel)
    return () => {
      if (timer.current) clearTimeout(timer.current)
      window.removeEventListener('blur', cancel)
      window.removeEventListener('keydown', stop)
      document.removeEventListener('visibilitychange', cancel)
    }
  }, [])
  return (
    <>
      <button
        type="button"
        className={'btn hold ' + (danger ? 'danger' : 'primary') + (holding ? ' pressing' : '')}
        disabled={busy}
        onPointerDown={(e) => {
          if (e.button !== 0 || !e.isPrimary || busy) return
          cancel()
          start.current = performance.now()
          set(true)
          timer.current = setTimeout(() => {
            if (performance.now() - start.current >= 1190) void execute()
          }, 1200)
        }}
        onContextMenu={(e) => e.preventDefault()}
        onPointerLeave={cancel}
        onPointerUp={cancel}
        onPointerCancel={cancel}
        onBlur={cancel}
        onClick={(e) => {
          if (!e.detail) show(true)
        }}
      >
        {busy ? <LoaderCircle className="spin" /> : <ShieldCheck />}
        <span>{busy ? 'Checking…' : label}</span>
      </button>
      {prompt && (
        <Modal title={label.replace('Hold to ', '')} close={() => show(false)}>
          <p>Confirm this exact action once. It will be checked again on the server.</p>
          <div className="row">
            <button className="btn" onClick={() => show(false)}>
              Cancel
            </button>
            <button className={'btn ' + (danger ? 'danger' : 'primary')} onClick={execute}>
              Confirm once
            </button>
          </div>
        </Modal>
      )}
    </>
  )
}
export const fmt = (n: number) =>
  Intl.NumberFormat('en-US', { notation: 'compact', maximumFractionDigits: 1 }).format(n)
export function ago(d: string) {
  const m = Math.max(0, Math.floor((Date.now() - Date.parse(d)) / 60000))
  return m < 1
    ? 'Just now'
    : m < 60
      ? m + 'm ago'
      : m < 1440
        ? Math.floor(m / 60) + 'h ago'
        : Math.floor(m / 1440) + 'd ago'
}
export function Risk({ r }: { r: RequestRecord }) {
  return (
    <span className={'badge ' + (r.risk > 60 ? 'red' : r.risk > 40 ? 'amber' : 'green')}>
      {r.level[0] + r.level.slice(1).toLowerCase()} · {r.risk}
    </span>
  )
}
export function download(name: string, data: unknown) {
  const a = document.createElement('a'),
    url = URL.createObjectURL(
      new Blob([typeof data === 'string' ? data : JSON.stringify(data, null, 2)], {
        type: name.endsWith('.csv') ? 'text/csv' : 'application/json',
      }),
    )
  a.href = url
  a.download = name
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
