import type { ScheduleGanttItem, ScheduleResult } from '@/types/scheduling'

export function itemSn(item: ScheduleGanttItem | ScheduleResult) {
  return item.sn || '—'
}

export function itemOperation(item: ScheduleGanttItem) {
  return item.operation_name || item.operation_code || '—'
}

export function itemResource(item: ScheduleGanttItem) {
  return item.resource_name || item.resource_id || '—'
}

export function itemPerson(item: ScheduleGanttItem) {
  return item.person_name || item.person_id || '—'
}

export function itemIsLate(item: ScheduleGanttItem) {
  return item.late === true || item.task_status === 'LATE'
}

export function itemIsConflict(item: ScheduleGanttItem) {
  return item.task_status === 'CONFLICT'
}

export function statusLabel(status: string) {
  const labels: Record<string, string> = {
    UNSCHEDULED: '未排',
    SCHEDULED: '已排',
    IN_PROGRESS: '进行中',
    COMPLETED: '已完成',
    LATE: '迟到',
    CONFLICT: '约束冲突',
    FROZEN: '冻结',
    PLANNED: '已计划',
    PLANNED_WITH_FROZEN_TASK: '含冻结任务',
    UNASSIGNED: '未分配',
  }
  return labels[status] ?? status
}

export function statusType(status: string): 'primary' | 'success' | 'warning' | 'danger' | 'info' | undefined {
  if (status === 'COMPLETED') return 'success'
  if (status === 'IN_PROGRESS' || status === 'SCHEDULED') return 'primary'
  if (status === 'LATE') return 'warning'
  if (status === 'CONFLICT' || status === 'UNSCHEDULED') return 'danger'
  return 'info'
}

export function formatDateTime(value?: string | null) {
  if (!value) return '—'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return value
  return new Intl.DateTimeFormat('zh-CN', {
    month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hour12: false,
  }).format(date)
}

export function formatNumber(value?: number, digits = 0) {
  if (value === undefined || value === null || !Number.isFinite(value)) return '—'
  return new Intl.NumberFormat('zh-CN', { maximumFractionDigits: digits }).format(value)
}

export function uniqueItemValues(items: ScheduleGanttItem[], getter: (item: ScheduleGanttItem) => string) {
  return [...new Set(items.map(getter).filter((value) => value !== '—' && value.trim()))].sort((a, b) => a.localeCompare(b, 'zh-CN'))
}

export function deltaClass(delta?: number) {
  if (delta === undefined || !Number.isFinite(delta) || delta === 0) return 'neutral'
  return delta < 0 ? 'positive' : 'negative'
}
