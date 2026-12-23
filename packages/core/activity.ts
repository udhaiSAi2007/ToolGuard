import type { Audit, RequestRecord, WorkspaceState } from './types'

export function requestEvent(r: RequestRecord): Audit {
  return {
    id: r.id,
    requestId: r.id,
    timestamp: r.createdAt,
    event: r.action,
    detail: r.reason,
    status: r.status,
    decision: r.decision,
    risk: r.risk,
    userId: r.userId,
    agentId: r.agentId,
    tool: r.tool,
  }
}

// Export a fixed schema from freshly authorized records, never UI fragments,
// conversation text, document names, message content, or approval tickets.
export function eventRows(state: WorkspaceState, workspace: string, audit: boolean, selected: Set<string>) {
  const requests = new Map(state.requests.map((r) => [r.id, r]))
  const events = audit ? state.audit : state.requests.map(requestEvent)
  return events
    .filter((e) => selected.has(e.id))
    .map((e) => {
      const r = requests.get(e.requestId)
      return {
        id: e.id,
        timestamp: e.timestamp,
        workspace,
        userId: e.userId,
        agentId: e.agentId,
        event: e.event,
        detail: e.detail,
        requestId: e.requestId,
        trace: e.traceId ?? r?.traceId ?? '',
        tool: e.tool,
        operation: e.operation ?? r?.operation ?? '',
        resource: r?.source === 'document' ? 'Document' : (r?.resource ?? ''),
        policyId: r?.policyId ?? '',
        policyVersion: e.policyVersion ?? r?.policyVersion ?? null,
        risk: e.risk,
        level: r?.level ?? null,
        riskFactors: r?.factors ?? {},
        findings: r?.findings.map(({ category, source, severity }) => ({ category, source, severity })) ?? [],
        decision: e.decision,
        status: e.status,
        currentStatus: r?.status ?? null,
      }
    })
}
export function csv(rows: Record<string, unknown>[]) {
  const columns = Object.keys(rows[0] ?? {})
  const quote = (v: unknown) => {
    const t = v == null ? '' : typeof v === 'object' ? JSON.stringify(v) : String(v)
    return '"' + (/^[=+@\-\s]/.test(t) ? "'" : '') + t.replaceAll('"', '""') + '"'
  }
  return [columns, ...rows.map((row) => columns.map((k) => row[k]))]
    .map((row) => row.map(quote).join(','))
    .join('\r\n')
}

export function notifications(s: WorkspaceState) {
  // Older audit records predate the explicit delivery marker.
  return s.audit
    .filter(
      (e) =>
        e.notice ??
        (e.event === 'Approval requested' ||
          e.event === 'Budget reached' ||
          e.event === 'Suspicious activity reported' ||
          (e.event === 'Request evaluated' && e.status === 'blocked')),
    )
    .slice(0, s.unread)
}
