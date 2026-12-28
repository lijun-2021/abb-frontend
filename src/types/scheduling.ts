export type ScheduleRunStatus = 'QUEUED' | 'RUNNING' | 'VALIDATING' | 'PUBLISHED' | 'INFEASIBLE' | 'FAILED' | 'STALE' | string
export type ScheduleResultStatus = 'FEASIBLE' | 'INFEASIBLE' | 'FAILED' | string
export type ScheduleTaskStatus = 'UNSCHEDULED' | 'SCHEDULED' | 'IN_PROGRESS' | 'COMPLETED' | 'LATE' | 'CONFLICT' | string

export interface ScheduleSummary {
  task_count: number
  scheduled_count: number
  unscheduled_count: number
  late_count: number
  resource_count: number
  makespan_minutes: number
}

export interface ScheduleMetric {
  metric_key: string
  value: number
  unit: string
}

export interface ScheduleResult {
  sn: string
  project_name: string | null
  product_type: string | null
  ddl_at: string | null
  ddl_hint: string | null
  schedule_status: 'FROZEN' | 'PLANNED' | 'PLANNED_WITH_FROZEN_TASK' | 'UNASSIGNED' | string
  voltage_area: string | null
  voltage_person_id: string | null
  voltage_person_name: string | null
  voltage_start: string | null
  voltage_end: string | null
  function_area: string | null
  function_person_id: string | null
  function_person_name: string | null
  function_start: string | null
  function_end: string | null
  unassigned_reason_code: string | null
  unassigned_reason_desc: string | null
  is_frozen: boolean
  generated_at: string | null
  create_time: string | null
  update_time: string | null
  is_deleted: boolean
  id: string | number
  schedule_batch_id: string | null
}

export interface ScheduleGanttItem {
  item_id: string
  task_id: string
  sn: string
  order_no: string
  operation_code: string
  operation_name: string
  sequence: number
  task_status: ScheduleTaskStatus
  resource_id: string | null
  resource_name: string | null
  person_id: string | null
  person_name: string | null
  start_at: string | null
  end_at: string | null
  due_at: string | null
  actual_start: string | null
  actual_end: string | null
  late: boolean
  is_frozen: boolean
  constraint_note: string | null
  input_snapshot_id: string
  run_id: string
}

export interface ScheduleRunResponse {
  run_id: string
  input_snapshot_id: string
  input_fingerprint: string
  scope: string
  status: ScheduleRunStatus | string
  result_status: ScheduleResultStatus | string
  algorithm_name: string | null
  algorithm_version: string | null
  rule_version: string | null
  model_version: string | null
  is_demo: boolean
  created_at: string
  published_at: string | null
  summary: ScheduleSummary
  metrics: ScheduleMetric[]
  diagnostics: string[]
  stale: boolean
  trace_available: boolean
  trace_note: string | null
  results: ScheduleResult[]
  items: ScheduleGanttItem[]
}

export interface CreateScheduleRunRequest {
  scenario: 'BASE'
}
