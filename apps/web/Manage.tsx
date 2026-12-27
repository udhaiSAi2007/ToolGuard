'use client'
import { operations, grantedOperations } from '../../packages/core/operations'
import { useState } from 'react'
import { Download, Plus, History, ChevronLeft, ChevronRight, Trash2, Shield, Settings2 } from 'lucide-react'
import {
  tools,
  type Agent,
  type Policy,
  type RequestRecord as Req,
  type Tool,
} from '../../packages/core/types'
import { useApp, AgentIcon, ToolIcon, Modal, Hold, Toggle, download, ago, fmt, Submit } from './Ui'
import { counts, dateRange, inRange, resultNames, resultIndex } from '../../packages/core/calendar'
import { csv, eventRows, requestEvent } from '../../packages/core/activity'
import { Analytics, Details } from './Review'
import { inBrowserDemo } from './mode'
export function Monitor({ page, initial }: { page: string; initial?: string }) {
  const { state: s, user, go, run, toast } = useApp(),
    audit = page === 'Audit Logs',
    overview = page === 'Overview'
  const [initialResult, initialDays] = (initial || '').split(':')
  const [q, query] = useState(''),
    [pg, change] = useState(0),
    [id, show] = useState(initial || ''),
    [filters, set] = useState<Record<string, string>>({
      Period: initialDays === '14' || initialDays === '30' ? 'Last ' + initialDays + ' days' : 'Last 7 days',
      Result: resultNames.includes(initialResult) ? initialResult : '',
    })
  const requests = new Map(s.requests.map((r) => [r.id, r]))
  const active = s.audit.find((a) => a.id === id)
  const selected = requests.get(active?.requestId ?? id)
  const timeline = id
    ? s.audit
        .filter((e) => (selected ? requests.get(e.requestId)?.traceId === selected.traceId : e.id === id))
        .reverse()
    : []
  const find = (k: string, v: string) => !filters[k] || filters[k] === v
  const period = filters.Period
  const range = dateRange(
    period,
    audit ? s.audit.map((a) => a.timestamp) : s.requests.map((r) => r.createdAt),
    filters.From,
    filters.To,
  )
  const agent = (id: string) => s.agents.find((a) => a.id === id)?.name || 'Workspace'
  const options: Record<string, string[]> = {
    Period: ['Today', 'Last 7 days', 'Last 14 days', 'Last 30 days', 'Custom'],
    Agent: [...new Set([...s.agents.map((a) => a.id), ...s.requests.map((r) => r.agentId)])],
    Tool: [...tools],
    User: [...new Set([user.id, ...s.audit.map((e) => e.userId)])],
    Decision: ['ALLOW', 'REQUIRE_APPROVAL', 'BLOCK'],
    Risk: ['LOW', 'MODERATE', 'ELEVATED', 'HIGH', 'CRITICAL'],
    Severity: ['LOW', 'MODERATE', 'ELEVATED', 'HIGH', 'CRITICAL'],
    Category: [...new Set(s.requests.flatMap((r) => r.findings.map((f) => f.category)))],
    Result: resultNames,
  }
  function match(r: Req, status = r.status) {
    return (
      find('Agent', r.agentId) &&
      find('Tool', r.tool) &&
      find('Decision', r.decision) &&
      find('Risk', r.level) &&
      (!filters.Category || r.findings.some((f) => find('Category', f.category))) &&
      (!filters.Severity || r.findings.some((f) => find('Severity', f.severity))) &&
      find('Result', resultNames[resultIndex(status)])
    )
  }
  const matches = (v: unknown) => !q || JSON.stringify(v).toLowerCase().includes(q.toLowerCase())
  const rs = s.requests.filter(
    (r) =>
      inRange(r.createdAt, range) && match(r) && find('User', r.userId) && matches([r, agent(r.agentId)]),
  )
  const rows = audit
    ? s.audit.filter((a) => {
        const r = requests.get(a.requestId)
        return (
          inRange(a.timestamp, range) &&
          find('User', a.userId) &&
          matches([
            a,
            r?.traceId,
            r?.resource,
            r?.operation,
            agent(a.agentId),
            r?.findings.map((f) => f.category),
          ]) &&
          (r
            ? match(r, a.status ?? r.status)
            : !Object.entries(filters).some(([k, v]) => v && !['Period', 'From', 'To', 'User'].includes(k)))
        )
      })
    : rs.map(requestEvent)
  const pages = Math.max(1, Math.ceil(rows.length / 12)),
    offset = Math.min(pg, pages - 1) * 12
  const update = (key: string, value: string) => {
    change(0)
    set({ ...filters, [key]: value })
  }
  const [exporting, busy] = useState(false)
  async function exportSelected(format: 'csv' | 'json') {
    busy(true)
    const ids = new Set(rows.map((e) => e.id))
    try {
      const fresh = await run({
        type: 'authorizeExport',
        scope: audit ? 'audit' : 'requests',
        userId: user.id,
        workspaceId: user.workspaceId,
        format,
      })
      const records = eventRows(fresh, user.workspaceId, audit, ids)
      if (records.length !== ids.size) return toast('The selection changed. Refresh and export again.')
      download('toolguard.' + format, format === 'csv' ? csv(records) : records)
    } catch {
      toast('Export unavailable. Check your current workspace and session.')
    } finally {
      busy(false)
    }
  }
  const metrics = {
    'Total requests': rs.length,
    Allowed: rs.filter((r) => r.decision === 'ALLOW').length,
    Blocked: counts(rs)[2],
    Rejected: rs.filter((r) => r.status === 'rejected').length,
    Pending: counts(rs)[1],
    'Mean risk': rs.length ? (rs.reduce((n, r) => n + r.risk, 0) / rs.length).toFixed(1) : '—',
    'High or critical': rs.filter((r) => r.risk > 60).length,
    Injections: rs.filter((r) => r.findings.some((f) => f.source !== 'policy')).length,
    'Intent mismatch': rs.filter((r) => /intent/i.test(r.reason) || r.factors['Intent mismatch']).length,
    'Leakage alerts': rs.filter((r) => r.findings.some((f) => /exfil|disclos|leak/i.test(f.category))).length,
    'Active agents': s.agents.filter((a) => a.status === 'active').length,
    'Tools enabled': s.tools.length,
  }
  return (
    <>
      <section className="panel block filters">
        <input
          placeholder="Search events…"
          aria-label="Search events"
          value={q}
          onChange={(e) => {
            query(e.target.value)
            change(0)
          }}
        />
        {Object.entries(options).map(([k, vs]) => (
          <select
            key={k}
            aria-label={k}
            value={vs.includes(filters[k]) ? filters[k] : ''}
            onChange={(e) => update(k, e.target.value)}
          >
            <option value="">{k === 'Period' ? 'All time' : k}</option>
            {vs.map((v) => (
              <option key={v} value={v}>
                {k === 'User' && v === user.id
                  ? user.name
                  : k === 'Agent'
                    ? agent(v) === 'Workspace'
                      ? 'Removed · ' + v.slice(0, 8)
                      : agent(v)
                    : v}
              </option>
            ))}
          </select>
        ))}
        {period === 'Custom' &&
          ['From', 'To'].map((k) => (
            <label key={k}>
              {k} <input type="date" value={filters[k] || ''} onChange={(e) => update(k, e.target.value)} />
            </label>
          ))}
        <button
          className="btn"
          onClick={() => {
            set({})
            query('')
            change(0)
          }}
        >
          Clear
        </button>
      </section>
      {range.first > range.last && <p role="alert">Choose an end date on or after the start date.</p>}
      {!audit && (
        <div className="metricGrid">
          {Object.entries(metrics).map(([k, v]) => (
            <div key={k} className="panel">
              <p>{k}</p>
              <strong>{v}</strong>
            </div>
          ))}
        </div>
      )}
      {overview && (
        <Analytics
          subset={rs}
          range={range}
          onResult={(result) => update('Result', filters.Result === result ? '' : result)}
        />
      )}
      <section className="panel block stack">
        <div className="between wrap">
          <h2>
            {audit ? 'Audit trail' : 'Event timeline'} · {rows.length}
          </h2>
          <div className="row">
            <button
              className="btn"
              disabled={!rows.length || exporting}
              onClick={() => exportSelected('csv')}
            >
              <Download />
              CSV
            </button>
            <button
              className="btn"
              disabled={!rows.length || exporting}
              onClick={() => exportSelected('json')}
            >
              <Download />
              JSON
            </button>
          </div>
        </div>
        {rows.slice(offset, offset + 12).map((a) => (
          <button className="event" key={a.id} onClick={() => show(a.id)}>
            <span>
              <b>{a.event}</b>
              <small>{new Date(a.timestamp).toLocaleString()}</small>
            </span>
            <span>
              {agent(a.agentId)} · {a.tool || 'Control'}
            </span>
            <span>{a.decision || 'Change'}</span>
            <span className={'badge ' + (a.risk > 60 ? 'red' : a.risk > 40 ? 'amber' : 'green')}>
              {a.status || 'Recorded'} · {a.risk}
            </span>
          </button>
        ))}
        {!rows.length && <p className="empty">No records match these filters.</p>}
        <div className="row">
          <button
            className="icon"
            aria-label="Previous page"
            disabled={!offset}
            onClick={() => change(offset / 12 - 1)}
          >
            <ChevronLeft />
          </button>
          {offset / 12 + 1} / {pages}
          <button
            className="icon"
            aria-label="Next page"
            disabled={offset / 12 + 1 >= pages}
            onClick={() => change(offset / 12 + 1)}
          >
            <ChevronRight />
          </button>
        </div>
      </section>
      {(selected || s.audit.some((a) => a.id === id)) && (
        <Modal title="Event details" close={() => show('')} drawer>
          {active && (
            <div className="stack details">
              <h3>{active.event}</h3>
              <p>{active.detail}</p>
              <dl>
                {Object.entries({
                  'Event ID': active.id,
                  Workspace: user.workspaceId,
                  User: active.userId,
                  Recorded: new Date(active.timestamp).toLocaleString(),
                  'Status at event': active.status || 'Recorded',
                }).map(([label, value]) => (
                  <div key={label}>
                    <dt>{label}</dt>
                    <dd>{value}</dd>
                  </div>
                ))}
              </dl>
            </div>
          )}
          {selected && <Details r={selected} />}
          {selected?.status === 'pending' && (
            <button className="btn primary" onClick={() => go('Approval Queue', selected.id)}>
              Review request
            </button>
          )}
          {selected && (
            <div className="stack timeline">
              <h3>Trace timeline</h3>
              {timeline.map((e) => (
                <button
                  key={e.id}
                  aria-current={e.id === active?.id ? 'step' : undefined}
                  onClick={(event) => {
                    show(e.id)
                    event.currentTarget.closest('[role="dialog"]')?.scrollTo({ top: 0 })
                  }}
                >
                  <small>
                    {new Date(e.timestamp).toLocaleString()} · {e.status}
                  </small>
                  <b>
                    {e.event} · {e.operation ?? requests.get(e.requestId)?.operation}
                  </b>
                  <span>{e.detail}</span>
                </button>
              ))}
            </div>
          )}
        </Modal>
      )}
    </>
  )
}
export function Usage() {
  const { state: s, run, toast } = useApp(),
    u = s.usage
  return (
    <>
      <section className="panel block stack">
        <h2>Simulation budget</h2>
        <h1>
          ${u.spent.toFixed(2)} <small>of ${u.budget}</small>
        </h1>
        <span className="meter">
          <i style={{ width: Math.min((u.spent * 100) / (u.budget || 1), 100) + '%' }} />
        </span>
        <p>
          {u.tokens.toLocaleString()} simulated tokens · {s.requests.length} requests
        </p>
        <p>{(u.localTokens ?? 0).toLocaleString()} local model tokens · ₹0 provider cost</p>
        <form
          className="row wrap"
          onSubmit={async (e) => {
            e.preventDefault()
            try {
              await run({ type: 'budget', amount: Number(new FormData(e.currentTarget).get('budget')) })
              toast('Budget saved')
            } catch {}
          }}
        >
          <label>
            Budget in USD{' '}
            <input name="budget" type="number" min="1" required max="1000000000" defaultValue={u.budget} />
          </label>
          <button className="btn primary">Update budget</button>
        </form>
      </section>
      <section className="panel block">
        <h2>Usage by agent</h2>
        {s.agents.map((a) => {
          const rows = s.requests.filter((r) => r.agentId === a.id)
          return (
            <div key={a.id} className="setting">
              <b className="row">
                <AgentIcon id={a.id} />
                {a.name}
              </b>
              <p>
                {fmt(rows.reduce((n, r) => n + r.tokens, 0))} tokens · $
                {rows.reduce((n, r) => n + r.cost, 0).toFixed(2)}
              </p>
            </div>
          )
        })}
      </section>
    </>
  )
}
function Permissions({ current, version }: { current?: Agent | Policy; version?: number }) {
  const [editingVersion] = useState(version)
  const [selected, select] = useState<Tool[]>(current?.tools || [])
  const [allowed, allow] = useState(() => grantedOperations({ tools: [...tools] }, current))
  const active = operations.filter((op) => selected.includes(op.tool))
  const count = active.filter((op) => allowed.includes(op.id)).length
  return (
    <>
      <input type="hidden" name="version" value={editingVersion ?? ''} />
      <fieldset>
        <legend>Tool permissions</legend>
        {tools.map((t) => (
          <label key={t} className="row">
            <input
              type="checkbox"
              name="tools"
              value={t}
              checked={selected.includes(t)}
              onChange={(e) => select(e.target.checked ? [...selected, t] : selected.filter((x) => x !== t))}
            />
            {t}
          </label>
        ))}
      </fieldset>
      {!!active.length && (
        <details className="operationPicker">
          <summary>
            Allowed operations · {count} of {active.length}
          </summary>
          <small>Only checked actions are permitted. Sensitive actions still require approval.</small>
          {tools
            .filter((t) => selected.includes(t))
            .map((t) => (
              <fieldset key={t}>
                <legend>{t}</legend>
                {active
                  .filter((op) => op.tool === t)
                  .map((op) => (
                    <label className="row" key={op.id}>
                      <input
                        type="checkbox"
                        name="operations"
                        value={op.id}
                        checked={allowed.includes(op.id)}
                        onChange={(e) =>
                          allow(e.target.checked ? [...allowed, op.id] : allowed.filter((v) => v !== op.id))
                        }
                      />
                      {op.label}
                    </label>
                  ))}
              </fieldset>
            ))}
        </details>
      )}
      {!count && (
        <small role="status">No operations allowed. This configuration blocks every tool request.</small>
      )}
    </>
  )
}

export function Manage({ page, initial }: { page: string; initial?: string }) {
  const { state: s, run, go, toast } = useApp(),
    agents = page === 'AI Agents',
    policies = page === 'Security Policies'
  const [edit, select] = useState(initial || ''),
    [remove, del] = useState(''),
    [status, busy] = useState(''),
    [restore, setRestore] = useState<Policy>(),
    [preview, see] = useState<Policy>()
  const [simulation, setSimulation] = useState<
    Array<{
      agent: string
      operation: string
      resource: string
      decision: string
      reason: string
      risk: number
    }>
  >([])
  const a = s.agents.find((x) => x.id === edit),
    p = s.policies.find((x) => x.id === edit),
    v = restore || p
  const req = s.requests.filter((r) => r.agentId === edit)
  const fields = ['domains', 'deniedOperations', 'deniedResources', 'sensitiveResources'] as const
  const close = () => {
    select('')
    busy('')
    see(undefined)
    setRestore(undefined)
  }
  async function save(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const fd = new FormData(e.currentTarget),
      str = (k: string) => String(fd.get(k) || '').trim(),
      version = Number(str('version')) || undefined,
      common = {
        name: str('name'),
        tools: fd.getAll('tools') as Tool[],
        operations: fd.getAll('operations') as string[],
      }
    busy('saving')
    try {
      if (agents)
        await run({
          type: 'saveAgent',
          agent: {
            ...common,
            id: a?.id,
            version,
            description: str('description'),
            status: str('status') as Agent['status'],
            limit: Number(str('limit')),
            policyId: str('policyId'),
          },
        })
      else {
        const list = (k: string) =>
          str(k)
            .split(',')
            .map((i) => i.trim())
            .filter(Boolean)
        const policy: Policy = {
          ...common,
          id: p?.id || '',
          version: version || 1,
          enabled: fd.has('enabled'),
          domains: list('domains'),
          allowSharing: fd.has('sharing'),
          requireApproval: fd.has('approval'),
          allowMax: +str('allowMax'),
          blockMin: +str('blockMin'),
          rateLimit: +str('rateLimit'),
          deniedOperations: list('deniedOperations'),
          deniedResources: list('deniedResources'),
          sensitiveResources: list('sensitiveResources'),
        }
        if (policy.allowMax >= policy.blockMin) {
          toast('Block threshold must exceed allow threshold')
          busy('')
          return
        }
        if (!preview || JSON.stringify(policy) !== JSON.stringify(preview)) {
          const rules = { ...policy, id: p?.id, version }
          if (inBrowserDemo()) {
            setSimulation((await import('./browser-demo')).workspace().preview(rules))
            see(policy)
            busy('')
            return
          }
          const response = await fetch('/api/workspace', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'X-ToolGuard-Context': location.pathname === '/demo' ? 'sandbox' : 'account',
            },
            body: JSON.stringify({
              type: 'previewPolicy',
              policy: rules,
            }),
          })
          const data = await response.json()
          if (!response.ok) {
            toast(data.error || 'Preview unavailable.')
            busy('error')
            return
          }
          setSimulation(data)
          see(policy)
          busy('')
          return
        }
        await run({ type: 'savePolicy', policy: { ...policy, id: p?.id, version } })
      }
      close()
      toast(agents ? 'Agent saved' : 'Policy saved')
    } catch {
      busy('error')
    }
  }
  const adapters = [
    'Read, draft, inspect, send and forward synthetic mail',
    'Inspect offline webpage snapshots',
    'Preview authorized test documents',
    'Read and propose updates to sample tickets',
    'Check the predefined sandbox status',
    'Query and submit synthetic service records',
  ]
  return (
    <>
      {(agents || policies) && (
        <div>
          <button className="btn primary" onClick={() => select('new')}>
            <Plus />
            Create {agents ? 'agent' : 'policy'}
          </button>
        </div>
      )}
      <div className="cardGrid">
        {agents
          ? s.agents.map((x) => {
              const rows = s.requests.filter((r) => r.agentId === x.id)
              return (
                <section className="panel stack block" key={x.id}>
                  <div className="between">
                    <h2 className="row">
                      <AgentIcon id={x.id} />
                      {x.name}
                    </h2>
                    <Toggle
                      label={'Enable ' + x.name}
                      on={x.status === 'active'}
                      change={(on) =>
                        run({ type: 'saveAgent', agent: { ...x, status: on ? 'active' : 'paused' } })
                      }
                    />
                  </div>
                  <p>{x.description}</p>
                  <small>
                    {x.status} · {x.model} · {rows[0] ? ago(rows[0].createdAt) : 'No activity'}
                  </small>
                  <p>{x.tools.join(' · ') || 'No permissions'}</p>
                  <small>{grantedOperations(x, x).length} operations allowed</small>
                  <small>
                    {rows.length} requests · {counts(rows)[1]} pending · {counts(rows)[2]} blocked
                  </small>
                  <div className="row wrap push">
                    <button className="btn" onClick={() => select(x.id)}>
                      <Settings2 />
                      Edit & history
                    </button>
                    <button className="icon" aria-label={'Delete ' + x.name} onClick={() => del(x.id)}>
                      <Trash2 />
                    </button>
                  </div>
                </section>
              )
            })
          : policies
            ? s.policies.map((x) => (
                <section className="panel stack block" key={x.id}>
                  <h2 className="row">
                    <Shield size={19} />
                    {x.name}
                  </h2>
                  <p>
                    {x.enabled ? 'Enabled' : 'Disabled'} · Version {x.version}
                  </p>
                  <p>{x.tools.join(' · ') || 'No tools'}</p>
                  <small>
                    Allow up to {x.allowMax} · Block at {x.blockMin} · {x.rateLimit} per minute
                  </small>
                  <button className="btn push" onClick={() => select(x.id)}>
                    <History />
                    Edit & version history
                  </button>
                </section>
              ))
            : tools.map((t, i) => (
                <section className="panel stack block" key={t}>
                  <div className="between">
                    <h2 className="row">
                      <ToolIcon name={t} />
                      {t}
                    </h2>
                    <Toggle
                      label={'Enable ' + t}
                      on={s.tools.includes(t)}
                      change={(enabled) => (enabled ? run({ type: 'setTool', tool: t, enabled }) : del(t))}
                    />
                  </div>
                  <p>{adapters[i]}</p>
                  <small>Simulated · {s.tools.includes(t) ? 'Enabled' : 'Disabled'}</small>
                  <button className="btn push" onClick={() => go('AI Chat', t)}>
                    Test in chat
                  </button>
                </section>
              ))}
      </div>
      {remove && (
        <Modal title={agents ? 'Delete agent' : 'Disable ' + remove} close={() => del('')}>
          <p>
            Pending requests tied to this permission may be invalidated. Review the audit log for past
            actions.
          </p>
          <Hold
            danger
            label={agents ? 'Hold to Delete' : 'Hold to Disable'}
            doIt={async () => {
              await run(
                agents
                  ? { type: 'deleteAgent', id: remove }
                  : { type: 'setTool', tool: remove as Tool, enabled: false },
              )
              del('')
            }}
          />
        </Modal>
      )}
      {edit && (policies || agents) && (
        <Modal
          title={(edit === 'new' ? 'Create ' : 'Edit ') + (agents ? 'agent' : 'policy')}
          close={close}
          wide
        >
          <form
            className="stack form"
            key={restore?.version ?? edit}
            onSubmit={save}
            onChange={() => see(undefined)}
          >
            <label>
              Name
              <input required maxLength={100} name="name" defaultValue={a?.name || v?.name} />
            </label>
            <Permissions current={a || v} version={(a || p)?.version} />
            {agents ? (
              <>
                <label>
                  Description
                  <textarea maxLength={600} name="description" defaultValue={a?.description} />
                </label>
                <label>
                  Status
                  <select name="status" defaultValue={a?.status}>
                    {['active', 'paused', 'disabled'].map((k) => (
                      <option key={k}>{k}</option>
                    ))}
                  </select>
                </label>
                <label>
                  Security policy
                  <select name="policyId" defaultValue={a?.policyId}>
                    {s.policies.map((z) => (
                      <option key={z.id} value={z.id}>
                        {z.name}
                      </option>
                    ))}
                  </select>
                </label>
                <label>
                  Request limit
                  <input
                    name="limit"
                    type="number"
                    required
                    min={1}
                    max={1000000}
                    defaultValue={a?.limit || 500}
                  />
                </label>
              </>
            ) : (
              <>
                <fieldset>
                  <label>
                    <input type="checkbox" name="enabled" defaultChecked={v?.enabled ?? true} /> Enabled
                  </label>
                  <label>
                    <input type="checkbox" name="sharing" defaultChecked={v?.allowSharing} /> External sharing
                  </label>
                  <label>
                    <input type="checkbox" name="approval" defaultChecked={v?.requireApproval} /> Always
                    require review
                  </label>
                </fieldset>
                {fields.map((k, i) => (
                  <label key={k}>
                    {
                      [
                        'Allowed recipient domains',
                        'Restricted operations',
                        'Restricted resources',
                        'Sensitive resources',
                      ][i]
                    }
                    <input name={k} placeholder="Comma-separated list" defaultValue={v?.[k].join(', ')} />
                  </label>
                ))}
                <div className="fields">
                  {(['allowMax', 'blockMin', 'rateLimit'] as const).map((k, i) => (
                    <label key={k}>
                      {['Allow up to', 'Block from', 'Rate per minute'][i]}
                      <input
                        type="number"
                        required
                        min={i === 2 ? 1 : 0}
                        max={i === 2 ? 10000 : 100}
                        name={k}
                        defaultValue={v?.[k] ?? [40, 81, 60][i]}
                      />
                    </label>
                  ))}
                </div>
                {preview && (
                  <div className="letter">
                    <h3>Policy preview</h3>
                    <p>
                      {s.agents.filter((x) => x.policyId === preview.id).length} assigned agents ·{' '}
                      {s.requests.filter((r) => r.policyId === preview.id && r.status === 'pending').length}{' '}
                      pending reviews affected.
                    </p>
                    <p>
                      {simulation.length
                        ? 'Test cases using ' + simulation[0].agent + ' permissions'
                        : 'Create an agent for a simulation'}
                    </p>
                    {simulation.map((v) => (
                      <div key={v.operation} className="setting">
                        <div>
                          <b>
                            {v.operation} · {v.resource}
                          </b>
                          <p>{v.reason}</p>
                        </div>
                        <small>
                          {v.decision.replace('_', ' ')} · {v.risk}
                        </small>
                      </div>
                    ))}
                    <p>Hard denials always take precedence. Saving creates a new version.</p>
                  </div>
                )}
              </>
            )}
            <Submit
              label={agents ? 'Save agent' : preview ? 'Confirm policy' : 'Preview changes'}
              status={status}
            />
          </form>
          {a && (
            <>
              <h3>Risk history</h3>
              {req.slice(0, 15).map((r) => (
                <button className="event" key={r.id} onClick={() => go('Audit Logs', r.id)}>
                  <b>{r.action}</b>
                  {r.risk}/100 · {r.status}
                </button>
              ))}
            </>
          )}
          {p &&
            s.policyHistory
              .filter((x) => x.id === p.id)
              .map((x) => (
                <button
                  className="btn"
                  key={x.version}
                  onClick={() => {
                    see(undefined)
                    setRestore(x)
                    toast('Review the restored rules and confirm to save')
                  }}
                >
                  Load version {x.version} for review
                </button>
              ))}
        </Modal>
      )}
    </>
  )
}
