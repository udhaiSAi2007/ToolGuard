import type { RequestRecord, Status } from './types'

const dayMs = 86400000
// Count local calendar dates, not elapsed 24-hour windows. Date input values
// are calendar labels and must not shift into yesterday in western time zones.
export function calendarDay(iso: string | Date): number {
  const d = typeof iso === 'string' ? new Date(iso) : iso
  return Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / dayMs
}
export type Period = { first: number; last: number; label: string }
export function dateRange(
  period: string,
  timestamps: string[],
  from = '',
  to = '',
  now = new Date(),
): Period {
  const today = calendarDay(now)
  if (period && period !== 'Custom' && period !== 'All time') {
    const days = period === 'Today' ? 1 : Number(/^Last (7|14|30) days$/.exec(period)?.[1] || 7)
    return { first: today - days + 1, last: today, label: period }
  }
  const custom = period === 'Custom'
  const last = custom && to ? Date.parse(to) / dayMs : today
  const first =
    custom && from
      ? Date.parse(from) / dayMs
      : timestamps.reduce((earliest, iso) => Math.min(earliest, calendarDay(iso)), last)
  return { first, last, label: custom ? 'Custom range' : 'All time' }
}
export function inRange(iso: string, range: Period) {
  const day = calendarDay(iso)
  return day >= range.first && day <= range.last
}

export const resultNames = ['Approved', 'Pending', 'Blocked', 'Closed']
export function resultIndex(status: Status) {
  if (status === 'executed' || status === 'approved') return 0
  if (status === 'pending') return 1
  if (status === 'blocked') return 2
  return 3
}
export function counts(rows: RequestRecord[]) {
  const groups = [0, 0, 0, 0]
  for (const r of rows) groups[resultIndex(r.status)]++
  return groups
}
const shortDay = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' })
const longDay = new Intl.DateTimeFormat('en-US', {
  month: 'short',
  day: 'numeric',
  year: 'numeric',
  timeZone: 'UTC',
})
export function trend(rows: RequestRecord[], range: Period, group: number) {
  const days = range.last - range.first + 1
  if (!Number.isSafeInteger(days) || days < 1) return []
  const span = Math.ceil(days / 30)
  const bins = Array.from({ length: Math.ceil(days / span) }, (_, i) => {
    const day = range.first + i * span,
      end = Math.min(day + span - 1, range.last)
    const label = shortDay.format(day * dayMs)
    const description =
      span === 1 ? longDay.format(day * dayMs) : longDay.formatRange(day * dayMs, end * dayMs)
    return { day: label, description, n: 0, v: 0 }
  })
  for (const row of rows) {
    const day = calendarDay(row.createdAt)
    if (day < range.first || day > range.last) continue
    const bucket = bins[Math.floor((day - range.first) / span)]
    bucket.n++
    if (resultIndex(row.status) === group) bucket.v++
  }
  return bins
}
