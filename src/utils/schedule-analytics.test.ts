import { describe, expect, it } from 'vitest'
import { buildDateRange, emptyScheduleSummary, formatDateInShanghai } from './schedule-analytics'

describe('schedule analytics range helpers', () => {
  it('builds inclusive date range with Asia/Shanghai dates', () => {
    expect(buildDateRange('2026-12-16', '2026-12-18')).toEqual(['2026-12-16', '2026-12-17', '2026-12-18'])
    expect(buildDateRange('2026-12-18', '2026-12-16')).toEqual([])
    expect(buildDateRange('', '2026-12-16')).toEqual([])
  })

  it('formats dates in Asia/Shanghai timezone', () => {
    expect(formatDateInShanghai(new Date('2026-12-17T16:30:00Z'))).toBe('2026-12-18')
    expect(formatDateInShanghai(new Date('2026-12-17T15:30:00Z'))).toBe('2026-12-17')
  })

  it('returns a zeroed summary', () => {
    expect(emptyScheduleSummary()).toEqual({
      total: 0,
      voltage: 0,
      function: 0,
      fat: 0,
      cabinets: 0,
      late: 0,
      frozen: 0,
      abnormalCabinets: 0,
    })
  })
})
