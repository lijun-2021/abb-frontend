import type { ScheduleRangeSummary } from '@/api/abb/schedule-api'

export const MAX_RANGE_DAYS = 31

const DAY_MS = 24 * 60 * 60 * 1000

export function emptyScheduleSummary(): ScheduleRangeSummary {
  return { total: 0, voltage: 0, function: 0, fat: 0, cabinets: 0, late: 0, frozen: 0, abnormalCabinets: 0 }
}

export function formatDateInShanghai(date: Date = new Date()): string {
  return date.toLocaleDateString('sv-SE', { timeZone: 'Asia/Shanghai' })
}

export function buildDateRange(start: string, end: string): string[] {
  if (!start || !end) return []
  const startMs = Date.parse(`${start}T00:00:00+08:00`)
  const endMs = Date.parse(`${end}T00:00:00+08:00`)
  if (Number.isNaN(startMs) || Number.isNaN(endMs) || startMs > endMs) return []
  const dates: string[] = []
  for (let ms = startMs; ms <= endMs; ms += DAY_MS) {
    dates.push(formatDateInShanghai(new Date(ms)))
  }
  return dates
}
