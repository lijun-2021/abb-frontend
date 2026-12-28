export type Role = 'ADMIN' | 'VIEWER'
export type ProjectStatus = '进行中' | '已完成'
export type MetricDirection = 'LOWER' | 'HIGHER'

export interface User {
  username: string
  role: Role
}

export interface CsrfResponse {
  token: string
  headerName: string
}

export interface Metric {
  id?: number
  name: string
  unit: string
  baseline: number
  optimized: number
  direction: MetricDirection
}

export interface Project {
  id: number
  name: string
  category: string
  description: string
  owner: string
  status: ProjectStatus
  demo: boolean
  metrics: Metric[]
}

export type ProjectPayload = Omit<Project, 'id' | 'metrics'> & {
  metrics: Array<Omit<Metric, 'id'>>
}

export interface LabSettings {
  labName: string
  subtitle: string
  logoText: string
}
