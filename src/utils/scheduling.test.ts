import { describe, expect, it } from 'vitest'
import type { ScheduleGanttItem } from '@/types/scheduling'
import { itemIsConflict, itemIsLate, itemOperation, itemSn, statusLabel, uniqueItemValues } from './scheduling'

function item(overrides: Partial<ScheduleGanttItem> = {}): ScheduleGanttItem {
  return {
    item_id: 'i-1', task_id: 't-1', sn: 'CAB-01', order_no: 'ORD-01', operation_code: 'OP-1', operation_name: '装配', sequence: 1,
    task_status: 'SCHEDULED', resource_id: 'r-1', resource_name: '工位 1', person_id: 'w-1', person_name: '张三',
    start_at: '2026-01-01T08:00:00+08:00', end_at: '2026-01-01T09:00:00+08:00', due_at: '2026-01-01T10:00:00+08:00', actual_start: null, actual_end: null,
    late: false, is_frozen: false, constraint_note: '', input_snapshot_id: 'snap-1', run_id: 'run-1', ...overrides,
  }
}

describe('scheduling transforms', () => {
  it('reads stable display fields without inventing missing values', () => {
    expect(itemSn(item({ sn: 'CAB-01' }))).toBe('CAB-01')
    expect(itemOperation(item({ operation_name: '', operation_code: 'OP-2' }))).toBe('OP-2')
    expect(itemSn(item({ sn: '' }))).toBe('—')
  })

  it('treats late status and explicit late flags consistently', () => {
    expect(itemIsLate(item({ task_status: 'LATE' }))).toBe(true)
    expect(itemIsLate(item({ late: true }))).toBe(true)
    expect(itemIsLate(item())).toBe(false)
  })

  it('does not turn a normal rule note into a conflict', () => {
    expect(itemIsConflict(item({ task_status: 'SCHEDULED', constraint_note: '按工序顺序执行' }))).toBe(false)
  })

  it('recognizes an explicit conflict status', () => {
    expect(itemIsConflict(item({ task_status: 'CONFLICT', constraint_note: '资源时间重叠' }))).toBe(true)
  })

  it('keeps a late flag separate from conflict', () => {
    const late = item({ task_status: 'LATE', late: true, constraint_note: '超过交期' })
    expect(itemIsLate(late)).toBe(true)
    expect(itemIsConflict(late)).toBe(false)
  })

  it('keeps filter options unique and readable', () => {
    const items = [item({ item_id: '1', operation_name: '压接' }), item({ item_id: '2', operation_name: '装配' }), item({ item_id: '3', operation_name: '压接' })]
    expect(uniqueItemValues(items, itemOperation)).toEqual(['压接', '装配'])
    expect(statusLabel('IN_PROGRESS')).toBe('进行中')
  })
})
