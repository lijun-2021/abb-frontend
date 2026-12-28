import type {
  CreateScheduleRunRequest,
  ScheduleRunResponse,
} from '@/types/scheduling'
import { requestJson } from './http'

const basePath = '/api/scheduling'

export function getCurrentSchedule(): Promise<ScheduleRunResponse> {
  return requestJson<ScheduleRunResponse>(`${basePath}/runs/current`)
}

export function getScheduleRuns(): Promise<ScheduleRunResponse[]> {
  return requestJson<ScheduleRunResponse[]>(`${basePath}/runs`)
}

export function createScheduleRun(request: CreateScheduleRunRequest, csrf?: { token: string; headerName: string }): Promise<ScheduleRunResponse> {
  return requestJson<ScheduleRunResponse>(`${basePath}/runs`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...(csrf ? { [csrf.headerName]: csrf.token } : {}),
    },
    body: JSON.stringify(request),
  })
}

export function getScheduleRun(run_id: string): Promise<ScheduleRunResponse> {
  return requestJson<ScheduleRunResponse>(`${basePath}/runs/${encodeURIComponent(run_id)}`)
}
