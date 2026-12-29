'use client'
import { useEffect, useState } from 'react'
import { useApp, Tabs, Toggle, Hold, Submit, download, Modal } from './Ui'
import { tools } from '../../packages/core/types'
import { gatewayModel, localModels, modelName, type ModelStatus } from '../../packages/core/models'
import { browserDemo, hosted } from './mode'
export async function account(action: string, form?: unknown) {
  const res = await fetch(
    '/api/auth/' + action,
    form === undefined
      ? { cache: 'no-store' }
      : { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(form) },
  )
  const data = await res.json()
  if (!res.ok) throw Error(data.message || 'Account request failed')
  return data
}
type Session = { createdAt: string; token: string; userAgent: string; expiresAt: string }
export default function SettingsView() {
  const [models, setModels] = useState<ModelStatus>()
  const { user, state: s, run, toast, logout } = useApp(),
    p = s.preferences
  const [tab, set] = useState('Profile'),
    [status, save] = useState(''),
    [sessions, list] = useState<Session[]>([]),
    [history, log] = useState<Session[]>([]),
    [action, choose] = useState(''),
    [setup, show] = useState<{ totpURI: string; backupCodes: string[] }>()
  async function photo(file?: File) {
    if (file && file.size > 1024 * 1024) {
      toast('Choose a photo up to 1 MiB.')
      return
    }
    save('saving')
    try {
      const res = await fetch('/api/profile', { method: file ? 'POST' : 'DELETE', body: file })
      if (!res.ok) throw Error('Check the image format, dimensions and file size.')
      save('success')
      location.reload()
    } catch (e) {
      save('error')
      toast((e as Error).message)
    }
  }
  const prefs = (values: typeof p) => run({ type: 'preferences', values })
  function setting(key: string, title: string, init: boolean, desc?: string) {
    return (
      <div className="setting" key={key}>
        <div>
          <b>{title}</b>
          <p>{desc}</p>
        </div>
        <Toggle label={title} on={Boolean(p[key] ?? init)} change={(v) => prefs({ [key]: v })} />
      </div>
    )
  }
  const perform = async (path: string, data: unknown) => {
    save('saving')
    try {
      const response = await account(path, data)
      save('success')
      toast('Account updated')
      if (path === 'two-factor/enable') show(response)
      else if (path === 'revoke-sessions' || path === 'delete-user') location.assign('/')
      else location.reload()
    } catch (e) {
      save('error')
      toast((e as Error).message)
    }
  }
  useEffect(() => {
    if (tab === 'Security' && !user.demo)
      Promise.all([account('list-sessions'), account('login-history')])
        .then(([a, b]) => {
          list(a)
          log(b)
        })
        .catch((e) => toast(e.message))
  }, [tab, user.demo])
  useEffect(() => {
    if (hosted || browserDemo || tab !== 'AI preferences') return
    const ctrl = new AbortController()
    fetch('/api/chat/models', {
      method: 'POST',
      headers: { 'X-ToolGuard-Context': user.demo ? 'sandbox' : 'account' },
      signal: ctrl.signal,
    })
      .then((r) => {
        if (!r.ok) throw Error()
        return r.json()
      })
      .then(setModels)
      .catch(() => {
        if (!ctrl.signal.aborted) setModels({ online: false, installed: [] })
      })
    return () => ctrl.abort()
  }, [tab, user.demo])
  function select(key: string, title: string, options: string[][]) {
    return (
      <label className="setting">
        {title}
        <select
          value={String(p[key] ?? options[0][0])}
          onChange={(e) => prefs({ [key]: e.target.value }).catch(() => {})}
        >
          {options.map(([id, label]) => (
            <option key={id} value={id}>
              {label}
            </option>
          ))}
        </select>
      </label>
    )
  }
  return (
    <section className="panel block stack preferences">
      <Tabs
        tabs={['Profile', 'Appearance', 'Security', 'Notifications', 'AI preferences', 'Privacy']}
        value={tab}
        set={set}
      />
      <div className="stack appear" key={tab}>
        {tab === 'Profile' && (
          <>
            <h2>{user.name}</h2>
            <p>
              {user.email} · {user.demo ? 'Temporary demo workspace' : 'Verified workspace owner'}
            </p>
            {!user.demo && (
              <div className="setting">
                <div>
                  <label className="stack">
                    Profile picture
                    <input
                      type="file"
                      accept="image/png,image/jpeg"
                      disabled={status === 'saving'}
                      onChange={(e) => {
                        const file = e.target.files?.[0]
                        if (file) void photo(file)
                      }}
                    />
                  </label>
                  <p>PNG or JPEG up to 1 MiB and 8 megapixels. Only a small thumbnail is kept.</p>
                </div>
                {user.image?.startsWith('data:image/webp;') && (
                  <button className="btn" onClick={() => photo()}>
                    Remove photo
                  </button>
                )}
              </div>
            )}
            <form
              className="form stack"
              onSubmit={async (e) => {
                e.preventDefault()
                const fd = new FormData(e.currentTarget)
                await prefs({ avatar: String(fd.get('avatar')) })
                if (!user.demo) await perform('update-user', { name: fd.get('name') })
                else toast('Avatar updated')
              }}
            >
              <label>
                Display name
                <input defaultValue={user.name} disabled={user.demo} name="name" required maxLength={80} />
              </label>
              <label>
                Profile monogram
                <input
                  name="avatar"
                  placeholder="Initials"
                  maxLength={2}
                  defaultValue={String(p.avatar || '')}
                />
              </label>
              <Submit status={status} label="Save profile" />
            </form>
            {user.demo && !browserDemo && <a href="/login">Sign in to manage your personal account</a>}
          </>
        )}
        {tab === 'Appearance' && (
          <div>
            {setting('opaque', 'Reduce transparency', false)}
            {setting('reduced', 'Reduce motion', false)}
            {setting('collapsed', 'Collapse sidebar', false)}
            {[
              ['glass', 'Panel opacity', 65],
              ['intensity', 'Transition duration', 100],
            ].map(([k, title, d]) => (
              <label className="setting" key={k}>
                {title}
                <input
                  type="range"
                  min={k === 'glass' ? 45 : 0}
                  max={100}
                  defaultValue={Number(p[k] ?? d)}
                  onPointerUp={(e) => prefs({ [k]: +e.currentTarget.value }).catch(() => {})}
                  onKeyUp={(e) => prefs({ [k]: +e.currentTarget.value }).catch(() => {})}
                />
              </label>
            ))}
          </div>
        )}
        {tab === 'Notifications' && (
          <div>
            {setting('alerts', 'Security alerts', true)}
            {setting('approvals', 'Approval requests', true)}
            {setting('critical', 'Critical findings', true)}
            {setting('usageAlerts', 'Usage alerts', true)}
            {!hosted &&
              !user.demo &&
              setting(
                'emails',
                'Email about blocked and pending actions',
                false,
                'Delivery follows your alert preferences. Essential account messages remain enabled.',
              )}
          </div>
        )}
        {tab === 'AI preferences' && (
          <div>
            {!hosted &&
              select('model', 'Model', [
                ['demo', 'Demo · Scripted'],
                ...localModels
                  .filter((m) => models?.installed.includes(m) || m === p.model)
                  .map((m) => [
                    m,
                    modelName(m) + (models?.installed.includes(m) ? ' · Local' : ' · Unavailable'),
                  ]),
              ])}
            {select(
              'agent',
              'Default agent',
              s.agents.map((a) => [a.id, a.name]).concat([['', 'Automatic']]),
            )}
            {select('tool', 'Default tool', [['', 'Automatic'], ...tools.map((t) => [t, t])])}
            {select('response', 'Response preference', [
              ['standard', 'Standard'],
              ['brief', 'Concise'],
            ])}
            {hosted ? (
              <p>
                {user.demo
                  ? 'This demo uses scripts. Sign in for AI chat.'
                  : modelName(gatewayModel) +
                    ' via AI Gateway handles chat text. Attachments stay in ToolGuard. Tool actions are simulated.'}
              </p>
            ) : browserDemo ? (
              <p>Chat uses scripts. Ollama is available in the local app only.</p>
            ) : (
              <p>
                {models?.online
                  ? 'Ollama connected to this computer.'
                  : models
                    ? 'Ollama offline.'
                    : 'Checking Ollama…'}{' '}
                Qwen runs locally. Demo uses scripts. All tools are simulated.
              </p>
            )}
          </div>
        )}
        {tab === 'Security' &&
          (user.demo ? (
            <>
              <p>This anonymous sandbox has no password or personal sessions.</p>
              {!browserDemo && <a href="/login">Sign in for account security</a>}
              <button className="btn" onClick={logout}>
                End demo session
              </button>
            </>
          ) : (
            <>
              {hosted ? (
                <p>Manage your password and two-factor authentication in GitHub.</p>
              ) : (
                <div className="row wrap">
                  <button className="btn" onClick={() => choose('change-password')}>
                    Change password
                  </button>
                  <button
                    className="btn"
                    onClick={() => choose('two-factor/' + (user.twoFactorEnabled ? 'disable' : 'enable'))}
                  >
                    {user.twoFactorEnabled ? 'Disable' : 'Enable'} two-factor authentication
                  </button>
                </div>
              )}
              <h3>Active sessions</h3>
              {sessions.map((v, i) => (
                <div key={i} className="setting">
                  <div>
                    <p>{v.userAgent}</p>
                    <small>Expires {new Date(v.expiresAt).toLocaleString()}</small>
                  </div>
                  <button className="btn" onClick={() => perform('revoke-session', { token: v.token })}>
                    Revoke
                  </button>
                </div>
              ))}
              <button className="btn" onClick={() => perform('revoke-sessions', {})}>
                Log out of all devices
              </button>
              <h3>Login history</h3>
              {history.map((l, i) => (
                <div key={i}>
                  <b>{new Date(l.createdAt).toLocaleString()}</b>
                  <p>{l.userAgent}</p>
                </div>
              ))}
            </>
          ))}
        {tab === 'Privacy' && (
          <>
            <p>Only essential cookies are used. No analytics or advertising trackers run here.</p>
            <a href="/cookies">Cookie policy</a>
            <div className="row wrap">
              <button
                className="btn"
                onClick={async () => {
                  try {
                    const workspace = await run({
                      type: 'authorizeExport',
                      scope: 'account',
                      format: 'json',
                      workspaceId: user.workspaceId,
                      userId: user.id,
                    })
                    download('toolguard-data.json', {
                      account: user.demo ? user : await account('export'),
                      workspace,
                    })
                  } catch (e) {
                    toast((e as Error).message)
                  }
                }}
              >
                Export my data
              </button>
              <Hold
                label="Hold to Clear Chats"
                danger
                doIt={async () => {
                  await run({ type: 'clearChats' })
                  toast('Chats cleared')
                }}
              />
            </div>
            {select('retention', 'Delete inactive chats after', [
              ['0', 'Keep until cleared'],
              ['7', '7 days'],
              ['30', '30 days'],
              ['90', '90 days'],
            ])}
            <p>
              {hosted && !user.demo
                ? 'Clearing conversations preserves security records.'
                : browserDemo || hosted
                  ? 'Refresh this tab to reset the entire demo, including security records.'
                  : 'Clearing conversations preserves security records. The local database keeps workspace history until account deletion.'}
            </p>
            {!user.demo && !hosted && (
              <button className="btn danger" onClick={() => choose('delete-user')}>
                Delete account
              </button>
            )}
          </>
        )}
      </div>
      {action && (
        <Modal
          title={
            action === 'change-password'
              ? 'Change password'
              : action === 'delete-user'
                ? 'Delete account'
                : 'Two-factor authentication'
          }
          close={() => {
            choose('')
            show(undefined)
            save('')
          }}
        >
          {setup ? (
            <form
              className="form stack"
              onSubmit={(e) => {
                e.preventDefault()
                void perform('two-factor/verify-totp', { code: new FormData(e.currentTarget).get('code') })
              }}
            >
              <p>
                Enter this setup key in your authenticator. Store the recovery codes privately before
                continuing.
              </p>
              <code>{new URL(setup.totpURI).searchParams.get('secret')}</code>
              <code>{setup.backupCodes.join(' ')}</code>
              <label>
                Authenticator code
                <input required name="code" pattern="[0-9]{6}" />
              </label>
              <Submit label="Verify code" status={status === 'saving' ? status : ''} />
            </form>
          ) : (
            <form
              id="account"
              className="form stack"
              onSubmit={(e) => {
                e.preventDefault()
                if (action !== 'delete-user')
                  void perform(action, Object.fromEntries(new FormData(e.currentTarget)))
              }}
            >
              <label>
                Current password
                <input
                  type="password"
                  autoComplete="current-password"
                  required
                  name={action === 'change-password' ? 'currentPassword' : 'password'}
                />
              </label>
              {action === 'change-password' && (
                <label>
                  New password
                  <input
                    type="password"
                    required
                    name="newPassword"
                    minLength={12}
                    maxLength={128}
                    autoComplete="new-password"
                  />
                </label>
              )}
              {action === 'delete-user' ? (
                <>
                  <p>
                    This permanently deletes your local account and its workspace. Enter your password and
                    confirm.
                  </p>
                  <Hold
                    label="Hold to Delete"
                    danger
                    doIt={async () => {
                      const form = document.querySelector<HTMLFormElement>('#account')!
                      if (form.reportValidity()) await perform(action, Object.fromEntries(new FormData(form)))
                    }}
                  />
                </>
              ) : (
                <Submit label="Continue" status={status} />
              )}
            </form>
          )}
        </Modal>
      )}
    </section>
  )
}
