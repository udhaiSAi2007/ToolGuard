'use client'
import { useState, useEffect, useRef } from 'react'
import {
  Wallet,
  Clock3,
  BellRing,
  Coins,
  ShieldCheck,
  Check,
  CircleCheck,
  ChevronDown,
  ArrowUpRight,
  SlidersHorizontal,
  FileText,
  Layers3,
  Fingerprint,
  Link2,
  Timer,
  Flag,
  Expand,
  Send,
  X,
  ScanEye,
  UserRound,
} from 'lucide-react'
import { AgentIcon, ToolIcon, Menu, Tabs, Modal, Hold, fmt, ago, Risk, useApp } from './Ui'
import type { RequestRecord as Req } from '../../packages/core/types'
import {
  counts,
  dateRange,
  inRange,
  type Period,
  resultNames as names,
  trend,
} from '../../packages/core/calendar'
import { notifications } from '../../packages/core/activity'
const colors = ['var(--mint)', '#ffc879', '#ff8581', '#899591']
function Mini({ i }: { i: number }) {
  const { state } = useApp()
  const requests = state.requests
  const included = i === 1 ? new Set(notifications(state).map((a) => a.requestId)) : undefined
  const ratio = requests.length ? requests.filter((r) => r.decision === 'ALLOW').length / requests.length : 0
  // Show risk for the most recent pending requests and unread alerts,
  // or cumulative token use. Empty workspaces keep a flat baseline.
  const bins = Array<number>(i === 0 ? 10 : 16).fill(0)
  if (i === 0 || i === 1) {
    const recent = requests
      .filter((r) => (i === 0 ? r.status === 'pending' : included?.has(r.id)))
      .slice(0, bins.length)
    recent.forEach((r, j) => {
      bins[bins.length - 1 - j] = r.risk
    })
  } else if (i === 2) {
    requests.forEach((r, index) => {
      const bucket = Math.floor(((requests.length - index - 1) * bins.length) / requests.length)
      bins[bucket] += r.tokens
    })
    for (let j = 1; j < bins.length; j++) bins[j] += bins[j - 1]
  }
  const max = Math.max(1, ...bins)
  const heights = bins.map((v) => (v / max) * 30)
  const path = heights
    .map((v, j) => (j ? 'L' : 'M') + (76 * j) / (bins.length - 1) + ' ' + (33 - v))
    .join(' ')
  return (
    <svg className="mini" viewBox="0 0 76 36" aria-hidden>
      {i === 0 ? (
        heights.map((h, j) => (
          <rect
            key={j}
            x={j * 8}
            y={33 - h}
            width="4"
            height={h + 3}
            rx="2"
            fill="currentColor"
            opacity={0.28 + j * 0.075}
          />
        ))
      ) : i === 3 ? (
        Array.from({ length: 50 }, (_, j) => (
          <circle
            key={j}
            cx={3 + (j % 10) * 7.7}
            cy={3 + Math.floor(j / 10) * 7.6}
            r="2.5"
            fill="currentColor"
            opacity={j < 50 - Math.round(ratio * 50) ? 0.22 : 0.79}
          />
        ))
      ) : (
        <>
          <defs>
            <linearGradient id={'m' + i} x2="0" y2="1">
              <stop stopColor="var(--mint)" stopOpacity=".38" />
              <stop offset="1" stopColor="var(--mint)" stopOpacity="0" />
            </linearGradient>
          </defs>
          <path d={path + ' V36H0Z'} fill={'url(#m' + i + ')'} />
          <path d={path} fill="none" stroke="var(--mint)" strokeWidth="2" strokeLinejoin="round" />
        </>
      )}
    </svg>
  )
}
export function Stats() {
  const { state: s, go } = useApp(),
    rs = s.requests,
    u = s.usage
  const cards = [
    ['Pending Review', Clock3, counts(rs)[1], 'Approval Queue'],
    ['Unread Security Alerts', BellRing, s.unread, 'Security Events'],
    ['Tokens Used', Coins, fmt(u.tokens), 'Usage and Budgets'],
    [
      'Auto-approved',
      ShieldCheck,
      rs.length
        ? ((rs.filter((r) => r.decision === 'ALLOW').length * 100) / rs.length).toFixed(1) + '%'
        : '—',
      'Audit Logs',
    ],
    ['Budget Used', Wallet, '$' + fmt(u.spent), 'Usage and Budgets'],
  ] as const
  return (
    <section className="stats">
      {cards.map(([label, Icon, value, link], i) => (
        <button
          className={'stat panel s' + i}
          key={label}
          onClick={() => go(link)}
          onPointerMove={(e) => {
            if (e.pointerType !== 'mouse') return
            const el = e.currentTarget,
              b = el.getBoundingClientRect()
            el.style.transform =
              'perspective(600px) rotateY(' +
              ((e.clientX - b.x) / b.width - 0.5) * 4 +
              'deg) rotateX(' +
              (0.5 - (e.clientY - b.y) / b.height) * 4 +
              'deg)'
          }}
          onPointerLeave={(e) => (e.currentTarget.style.transform = '')}
        >
          <span className="row">
            <Icon size={16} />
            {label}
          </span>
          <strong>
            {value}
            {i === 4 && <small> / ${u.budget.toLocaleString()}</small>}
          </strong>
          {i < 4 ? (
            <Mini i={i} />
          ) : (
            <span className="meter">
              <i
                style={{
                  width: (u.budget ? Math.min(100, (u.spent * 100) / u.budget) : u.spent ? 100 : 0) + '%',
                }}
              />
            </span>
          )}
        </button>
      ))}
    </section>
  )
}
function Trend({ rs, period, set }: { rs: Req[]; period: Period; set?: (d: number) => void }) {
  const [hover, h] = useState(-1),
    [filter, f] = useState(0)
  const data = trend(rs, period, filter)
  const days = data.length
  if (!days)
    return (
      <article className="panel chart trend">
        <h2>Review Trend</h2>
        <p>Select a valid date range.</p>
      </article>
    )
  const max = Math.ceil(Math.max(...data.map((d) => d.n), 4) / 4) * 4,
    step = 352 / days
  const pts = data.map((d, i) => [32 + step * (i + 0.5), 130 - (117 * d.v) / max])
  const curve = pts
    .map(([x, y], i) =>
      i
        ? 'C' +
          (x - step * 0.45) +
          ' ' +
          pts[i - 1][1] +
          ' ' +
          (x - step * 0.55) +
          ' ' +
          y +
          ' ' +
          x +
          ' ' +
          y
        : 'M' + x + ' ' + y,
    )
    .join(' ')
  return (
    <article className="panel chart trend">
      <div className="between">
        <h2>Review Trend</h2>
        {set ? (
          <Menu
            cls="smallBtn"
            label={'Last ' + days + ' days · Chart period'}
            button={
              <>
                Last {days} days
                <ChevronDown size={13} />
              </>
            }
          >
            {(close) =>
              [7, 14, 30].map((d) => (
                <button
                  key={d}
                  onClick={() => {
                    set(d)
                    close()
                  }}
                >
                  Last {d} days {days === d && <Check />}
                </button>
              ))
            }
          </Menu>
        ) : (
          <small>{period.label}</small>
        )}
      </div>
      <div className="row legend">
        <span>
          <i />
          All requests
        </span>
        <button onClick={() => f((filter + 1) % names.length)} title="Cycle result series">
          <i style={{ background: colors[filter] }} />
          {names[filter]} <ChevronDown size={12} />
        </button>
      </div>
      <svg
        className="trendSvg"
        viewBox="0 0 390 160"
        preserveAspectRatio="none"
        role="group"
        aria-label={'Review counts · ' + period.label}
      >
        {[0, 1, 2, 3, 4].map((i) => (
          <g key={i}>
            <path stroke="var(--line)" strokeDasharray="3 4" d={'M30 ' + (130 - i * 29.25) + 'H388'} />
            <text x="2" y={134 - i * 29.25}>
              {(i * max) / 4}
            </text>
          </g>
        ))}
        {data.map((d, i) => (
          <g key={i}>
            <rect
              x={pts[i][0] - Math.min(16, step * 0.28)}
              y={130 - (117 * d.n) / max}
              width={Math.min(32, step * 0.56)}
              height={(117 * d.n) / max}
              rx="4"
              fill="#bcead8"
              opacity={i === hover ? 0.48 : 0.2}
            />
            {i % Math.ceil(days / 7) === 0 && (
              <text x={Math.min(370, Math.max(47, pts[i][0]))} y="152" textAnchor="middle">
                {d.day}
              </text>
            )}
          </g>
        ))}
        <path
          d={curve}
          stroke={colors[filter]}
          strokeWidth="2.6"
          fill="none"
          pathLength="1"
          className="draw"
        />
        {pts.map(([x, y], i) => (
          <g key={i}>
            <circle
              cx={x}
              cy={y}
              r={hover === i ? 5 : 3}
              fill={colors[filter]}
              stroke="#154636"
              strokeWidth="1.4"
            />
            <rect
              tabIndex={0}
              role="img"
              aria-label={
                data[i].description + ' · ' + data[i].n + ' requests, ' + data[i].v + ' ' + names[filter]
              }
              onFocus={() => h(i)}
              onBlur={() => h(-1)}
              onMouseEnter={() => h(i)}
              onMouseLeave={() => h(-1)}
              x={x - step / 2}
              y="0"
              width={step}
              height="136"
              fill="transparent"
            />
          </g>
        ))}
      </svg>
      {data[hover] && (
        <div className="tip">
          {data[hover].description} · {data[hover].n} total · {data[hover].v} {names[filter]}
        </div>
      )}
    </article>
  )
}
export function Analytics({
  subset,
  range,
  onResult,
}: {
  subset?: Req[]
  range?: Period
  onResult?: (result: string) => void
}) {
  const { state: s, go } = useApp(),
    [days, set] = useState(7),
    [focus, highlight] = useState(-1)
  const period = range ?? dateRange('Last ' + days + ' days', [])
  const rs = subset ?? s.requests.filter((r) => inRange(r.createdAt, period)),
    n = counts(rs),
    total = rs.length
  return (
    <section className="analytics">
      <Trend rs={rs} period={period} set={range ? undefined : set} />
      <article className="panel chart">
        <div className="between">
          <h2>Review Results</h2>
          <button
            className="icon"
            aria-label="View security events"
            onClick={() => go('Security Events', range ? undefined : ':' + days)}
          >
            <ArrowUpRight />
          </button>
        </div>
        <div className="donutbox">
          <div className="donut">
            <svg viewBox="0 0 120 120" role="img" aria-label={total + ' requests'}>
              <circle cx="60" cy="60" r="50" stroke="var(--line)" strokeWidth="15" fill="none" />
              {n.map(
                (count, i) =>
                  count > 0 && (
                    <circle
                      key={i}
                      cx="60"
                      cy="60"
                      r="50"
                      stroke={colors[i]}
                      fill="none"
                      strokeWidth={focus === i ? 18 : 15}
                      pathLength="100"
                      strokeDasharray={Math.max(0.3, (count / total) * 100 - 1.05) + ' 100'}
                      strokeDashoffset={(-n.slice(0, i).reduce((x, y) => x + y, 0) / total) * 100}
                      transform="rotate(-90 60 60)"
                      opacity={focus < 0 || focus === i ? 1 : 0.32}
                      onMouseEnter={() => highlight(i)}
                      onMouseLeave={() => highlight(-1)}
                    />
                  ),
              )}
            </svg>
            <div>
              <strong>{focus < 0 ? total : n[focus]}</strong>
              <small>{focus < 0 ? 'Total' : names[focus]}</small>
            </div>
          </div>
          <div className="legend vertical">
            {n.map(
              (v, i) =>
                (i !== 3 || v > 0) && (
                  <button
                    key={i}
                    onFocus={() => highlight(i)}
                    onBlur={() => highlight(-1)}
                    onMouseEnter={() => highlight(i)}
                    onMouseLeave={() => highlight(-1)}
                    onClick={() =>
                      onResult ? onResult(names[i]) : go('Security Events', names[i] + ':' + days)
                    }
                  >
                    <i style={{ background: colors[i] }} />
                    {names[i]}
                    <b>{v}</b>
                  </button>
                ),
            )}
          </div>
        </div>
      </article>
      <article className="panel chart">
        <div className="between">
          <h2>Work by Agent</h2>
          <button className="icon" aria-label="All agents" onClick={() => go('AI Agents')}>
            <ArrowUpRight />
          </button>
        </div>
        <div className="workers">
          {s.agents.map((a) => {
            const list = rs.filter((r) => r.agentId === a.id),
              ns = counts(list)
            return (
              <button
                className="worker"
                key={a.id}
                title={ns.map((v, i) => names[i] + ' ' + v).join(' · ')}
                onClick={() => go('AI Agents', a.id)}
              >
                <AgentIcon id={a.id} />
                <span className="truncate">{a.name}</span>
                <span className="segments">
                  {ns.map((v, i) => v > 0 && <i key={i} style={{ flex: v, background: colors[i] }} />)}
                </span>
                <b>{list.length}</b>
              </button>
            )
          })}
        </div>
        <div className="legend row">
          {names.slice(0, 3).map((name, i) => (
            <span key={name}>
              <i style={{ background: colors[i] }} />
              {name}
            </span>
          ))}
        </div>
      </article>
    </section>
  )
}
function TimerLabel({ expires }: { expires: string }) {
  const [now, set] = useState(Date.now)
  useEffect(() => {
    const t = setInterval(() => set(Date.now()), 1000)
    return () => clearInterval(t)
  }, [])
  const secs = Math.max(0, Math.floor((Date.parse(expires) - now) / 1000))
  return (
    <small className="row">
      <Timer size={14} />
      {secs ? Math.floor(secs / 60) + ':' + String(secs % 60).padStart(2, '0') + ' left' : 'Expired'}
    </small>
  )
}
export function Details({ r }: { r: Req }) {
  const { state: s } = useApp()
  return (
    <div className="stack details">
      <div className="between">
        <h3>{r.action}</h3>
        <Risk r={r} />
      </div>
      <p>{r.reason}</p>
      <dl>
        {Object.entries({
          'Request ID': r.id,
          'Trace ID': r.traceId,
          Agent: s.agents.find((a) => a.id === r.agentId)?.name ?? r.agentId,
          Instruction: r.instruction,
          Operation: r.tool + ' · ' + r.operation,
          Resource: r.resource,
          Recipient: r.recipient,
          Attachment: r.attachment,
          Draft: r.draft,
          Source: r.source + ' · ' + r.reference,
          Decision: r.decision,
          Status: r.status,
          Policy: r.policyId + ' v' + r.policyVersion,
          Created: new Date(r.createdAt).toLocaleString(),
          Expires: r.expiresAt ? new Date(r.expiresAt).toLocaleString() : '',
          ...r.factors,
        }).map(
          ([k, v]) =>
            !!v && (
              <div key={k}>
                <dt>{k}</dt>
                <dd>{v}</dd>
              </div>
            ),
        )}
      </dl>
      {r.findings.map((f) => (
        <div key={f.id}>
          <b>
            {f.category} · {f.severity}
          </b>
          <p>
            {f.reason} {f.recommendation}
          </p>
          <small>
            {f.source} · {f.reference}
          </small>
        </div>
      ))}
    </div>
  )
}
function Evidence({ r }: { r: Req }) {
  const [tab, set] = useState('Overview'),
    { state: s, go } = useApp()
  const policy = s.policies.find((p) => p.id === r.policyId)
  const rows =
    tab === 'Overview'
      ? ([
          [UserRound, 'User intent', r.instruction],
          [
            ScanEye,
            'Security scan',
            r.findings.map((f) => f.reason).join(' ') || 'No injection indicators detected.',
          ],
          [
            Fingerprint,
            'Permissions',
            r.findings.some((f) => f.category === 'Permission violation')
              ? 'Permission check failed.'
              : r.tool + ' · ' + r.operation + ' checked at submission.',
          ],
          [ShieldCheck, policy?.name || 'Policy decision', r.reason],
        ] as const)
      : tab === 'Sources'
        ? ([
            [Link2, r.source, r.reference],
            [FileText, 'Target resource', r.resource],
            [Layers3, 'Policy version', (policy?.name ?? r.policyId) + ' · v' + r.policyVersion],
          ] as const)
        : s.audit
            .filter((a) => a.requestId === r.id)
            .map((a) => [Clock3, a.event, new Date(a.timestamp).toLocaleString() + ' · ' + a.detail] as const)
  return (
    <article className="panel review evidence">
      <div className="between">
        <h2>
          <Fingerprint />
          Evidence
        </h2>
        <button className="icon" aria-label="View audit history" onClick={() => go('Audit Logs', r.id)}>
          <ArrowUpRight />
        </button>
      </div>
      <Tabs tabs={['Overview', 'Sources', 'History']} value={tab} set={set} />
      <div className="evidenceRows appear" key={tab}>
        {rows.map(([Icon, title, body], i) => (
          <div key={i}>
            <span>
              <Icon size={16} />
            </span>
            <div>
              <h4>{title}</h4>
              <p>{body}</p>
            </div>
          </div>
        ))}
        {!rows.length && <p>No saved changes yet.</p>}
      </div>
    </article>
  )
}
export function Review({ initialId, queueOnly = false }: { initialId?: string; queueOnly?: boolean }) {
  const { state: s, go, run, toast } = useApp(),
    [id, select] = useState(initialId),
    [filter, set] = useState('All tools'),
    [details, show] = useState(false)
  const preview = useRef<HTMLElement>(null)
  const pending = s.requests.filter((r) => r.status === 'pending'),
    list = pending.filter((r) => filter === 'All tools' || r.tool === filter)
  const r = list.find((r) => r.id === id) ?? list[0]
  useEffect(() => {
    select(initialId)
    set('All tools')
  }, [initialId])
  async function act(type: 'approve' | 'reject' | 'report') {
    const next = await run({ type, id: r.id })
    const status = next.requests.find((q) => q.id === r.id)?.status
    toast(
      type === 'report'
        ? 'Suspicious activity reported'
        : status === 'executed'
          ? 'Approved · simulated action completed'
          : 'Request ' + status,
    )
    show(false)
  }
  return (
    <>
      {!queueOnly && (
        <>
          <Stats />
          <Analytics />
        </>
      )}
      <section className={'reviews ' + (queueOnly ? 'fullQ' : '')}>
        <article className="panel review queue">
          <div className="between">
            <h2>
              <Layers3 />
              Pending Queue <span className="count">{list.length}</span>
            </h2>
            <Menu label={'Filter queue · ' + filter} button={<SlidersHorizontal />}>
              {(close) =>
                ['All tools', ...new Set(pending.map((r) => r.tool))].map((t) => (
                  <button
                    key={t}
                    onClick={() => {
                      set(t)
                      close()
                    }}
                  >
                    {t}
                    {filter === t && <Check />}
                  </button>
                ))
              }
            </Menu>
          </div>
          <div className="queueList">
            {list.map((q) => (
              <button
                key={q.id}
                className={'qrow ' + (r.id === q.id ? 'selected' : '')}
                onClick={() => {
                  select(q.id)
                  if (innerWidth < 800)
                    requestAnimationFrame(() => preview.current?.scrollIntoView({ block: 'start' }))
                }}
                aria-pressed={q.id === r.id}
              >
                <AgentIcon id={q.agentId} />
                <span className="qbody">
                  <span className="between">
                    <b>{s.agents.find((a) => a.id === q.agentId)?.name || 'Archived agent'}</b>
                    <small>{ago(q.createdAt)}</small>
                  </span>
                  <span className="truncate">{q.action}</span>
                  <span className="between">
                    <small className="row">
                      <ToolIcon name={q.tool} />
                      {q.tool}
                    </small>
                    <Risk r={q} />
                  </span>
                </span>
              </button>
            ))}
          </div>
          {!list.length && (
            <p className="empty">
              {pending.length ? 'No matches. Select All tools.' : 'Your queue is clear.'}
            </p>
          )}
        </article>
        {r ? (
          <>
            <article key={r.id} ref={preview} className="panel review draft appear">
              <div className="between">
                <h2>
                  <FileText />
                  Draft Preview
                </h2>
                <div className="row">
                  <TimerLabel expires={r.expiresAt} />
                  <button className="icon" aria-label="View full details" onClick={() => show(true)}>
                    <Expand />
                  </button>
                </div>
              </div>
              <div className="between drafttitle">
                <h3>{r.action}</h3>
                <span className="smallBtn">
                  <ToolIcon name={r.tool} />
                  {r.tool}
                </span>
              </div>
              <div className="letter">
                <div className="row">
                  <span className="muted">{r.recipient ? 'To' : 'Target'}</span>
                  <b>{r.recipient || r.resource}</b>
                </div>
                <p>{r.draft || r.instruction}</p>
                {r.attachment && (
                  <span className="smallBtn">
                    <FileText size={14} />
                    {r.attachment}
                  </span>
                )}
              </div>
              <div className="between riskline">
                <span className="row">
                  <ShieldCheck size={16} /> Risk score
                </span>
                <span className="row">
                  <strong>
                    {r.risk}
                    <small>/100</small>
                  </strong>
                  <span className="meter">
                    <i style={{ width: r.risk + '%', background: r.risk > 60 ? colors[2] : colors[1] }} />
                  </span>
                </span>
              </div>
              <p className="reason">{r.reason}</p>
              <div className="row actions">
                <button className="btn danger" onClick={() => act('reject').catch(() => {})}>
                  <X />
                  Reject
                </button>
                <Hold doIt={() => act('approve')} />
              </div>
            </article>
            <Evidence key={'e' + r.id} r={r} />
            {details && (
              <Modal title="Approval details" close={() => show(false)} wide>
                <Details r={r} />
                <button className="btn danger" onClick={() => act('report').catch(() => {})}>
                  <Flag />
                  Report suspicious activity
                </button>
              </Modal>
            )}
          </>
        ) : (
          <div className="panel empty">
            <CircleCheck size={34} />
            <h2>No pending selection</h2>
            <p>Try a simulated action in AI Chat to review its permissions.</p>
            <button className="btn primary" onClick={() => go('AI Chat')}>
              <Send />
              Open AI Chat
            </button>
          </div>
        )}
      </section>
    </>
  )
}
