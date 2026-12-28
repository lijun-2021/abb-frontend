import type { CsrfResponse, LabSettings, Project, ProjectPayload, User } from '@/types'
import { requestJson } from './http'

function jsonHeaders(csrf?: CsrfResponse): Record<string, string> {
  return {
    'Content-Type': 'application/json',
    ...(csrf ? { [csrf.headerName]: csrf.token } : {}),
  }
}

export function getCsrf(): Promise<CsrfResponse> {
  return requestJson<CsrfResponse>('/api/auth/csrf')
}

export function login(username: string, password: string, csrf: CsrfResponse): Promise<User> {
  const body = new URLSearchParams({ username, password })
  return requestJson<User>('/api/auth/login', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded',
      [csrf.headerName]: csrf.token,
    },
    body,
  })
}

export function me(): Promise<User> {
  return requestJson<User>('/api/auth/me')
}

export function logout(csrf: CsrfResponse): Promise<void> {
  return requestJson<void>('/api/auth/logout', {
    method: 'POST',
    headers: { [csrf.headerName]: csrf.token },
  })
}

export function getProjects(): Promise<Project[]> {
  return requestJson<Project[]>('/api/projects')
}

export function getProject(id: number): Promise<Project> {
  return requestJson<Project>(`/api/projects/${id}`)
}

export function createProject(project: ProjectPayload, csrf?: CsrfResponse): Promise<Project> {
  return requestJson<Project>('/api/projects', {
    method: 'POST',
    headers: jsonHeaders(csrf),
    body: JSON.stringify(project),
  })
}

export function updateProject(id: number, project: ProjectPayload, csrf?: CsrfResponse): Promise<Project> {
  return requestJson<Project>(`/api/projects/${id}`, {
    method: 'PUT',
    headers: jsonHeaders(csrf),
    body: JSON.stringify(project),
  })
}

export function deleteProject(id: number, csrf?: CsrfResponse): Promise<void> {
  return requestJson<void>(`/api/projects/${id}`, { method: 'DELETE', headers: csrf ? { [csrf.headerName]: csrf.token } : undefined })
}

export function getSettings(): Promise<LabSettings> {
  return requestJson<LabSettings>('/api/settings')
}

export function updateSettings(settings: LabSettings, csrf?: CsrfResponse): Promise<LabSettings> {
  return requestJson<LabSettings>('/api/settings', {
    method: 'PUT',
    headers: jsonHeaders(csrf),
    body: JSON.stringify(settings),
  })
}
