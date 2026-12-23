import { it, expect } from 'vitest'
import { dateRange, trend, inRange, counts } from '../packages/core/calendar'
import type { RequestRecord, Status } from '../packages/core/types'
const now = new Date(2026, 2, 23, 16)
const row = (daysAgo: number, status: Status = 'executed') =>
  ({ createdAt: new Date(2026, 2, 23 - daysAgo, 23, 59).toISOString(), status }) as RequestRecord
const rows = [row(0), row(1), row(6), row(7), row(28), row(29), row(30), row(170), row(460)]
it.each([
  ['Today', 1],
  ['Last 7 days', 3],
  ['Last 14 days', 4],
  ['Last 30 days', 6],
  ['All time', 9],
] as const)('uses the same range for totals and the trend for %s', (period, total) => {
  const range = dateRange(
    period,
    rows.map((r) => r.createdAt),
    '',
    '',
    now,
  )
  expect(rows.filter((r) => inRange(r.createdAt, range))).toHaveLength(total)
  const bins = trend(rows, range, 0)
  expect(bins.length).toBeLessThanOrEqual(30)
  expect(bins.reduce((n, b) => n + b.v, 0)).toBe(total)
})
it('includes both historical boundaries and skips outside requests', () => {
  const range = dateRange('Custom', [], '2026-02-21', '2026-02-23', now)
  expect(trend(rows, range, 0).map((b) => b.n)).toEqual([1, 1, 1])
  expect(trend(rows, dateRange('Custom', [], '2026-03-10', '2026-03-09', now), 0)).toEqual([])
})
it('separates rejected or expired approvals from hard blocks', () => {
  expect(
    counts([row(0), row(0, 'rejected'), row(0, 'pending'), row(0, 'expired'), row(0, 'blocked')]),
  ).toEqual([1, 1, 1, 2])
})
