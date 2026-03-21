import axios from 'axios'

const api = axios.create({
  baseURL: '/api'
})

// Project Types
export interface Project {
  id: string
  name: string
  repo_url: string | null
  branch: string | null
  work_dir: string | null
  client_id: string | null
  created_at: string
  updated_at: string
}

// Task Types
export interface Task {
  id: string
  name: string
  project_id: string
  prompt: string
  agent_type: string
  model: string | null
  priority: number
  status: string
  client_id: string | null
  timeout: number
  auto_commit: boolean
  auto_push: boolean
  started_at: string | null
  finished_at: string | null
  created_at: string
  updated_at: string
}

export interface Client {
  id: string
  name: string
  token: string
  status: string
  last_heartbeat: string | null
  current_task_id: string | null
  supported_agents: string | null
  created_at: string
}

export interface ExecutionHistory {
  id: string
  task_id: string
  client_id: string
  status: string
  output: string | null
  error: string | null
  started_at: string
  finished_at: string | null
  created_at: string
}

// Project API
export const projectApi = {
  list: () =>
    api.get<Project[]>('/projects'),

  get: (id: string) =>
    api.get<Project>(`/projects/${id}`),

  create: (data: Partial<Project>) =>
    api.post<Project>('/projects', data),

  update: (id: string, data: Partial<Project>) =>
    api.put<Project>(`/projects/${id}`, data),

  delete: (id: string) =>
    api.delete(`/projects/${id}`)
}

// Task API
export const taskApi = {
  list: (params?: { status?: string; project_id?: string }) =>
    api.get<Task[]>('/tasks', { params }),

  get: (id: string) =>
    api.get<Task>(`/tasks/${id}`),

  create: (data: Partial<Task>) =>
    api.post<Task>('/tasks', data),

  update: (id: string, data: Partial<Task>) =>
    api.put<Task>(`/tasks/${id}`, data),

  delete: (id: string) =>
    api.delete(`/tasks/${id}`)
}

// Client API
export const clientApi = {
  list: () =>
    api.get<Client[]>('/clients'),

  get: (id: string) =>
    api.get<Client>(`/clients/${id}`),

  create: (name: string, supportedAgents?: string) =>
    api.post<Client>('/clients', { name, supported_agents: supportedAgents }),

  update: (id: string, data: Partial<Client>) =>
    api.put<Client>(`/clients/${id}`, data),

  delete: (id: string) =>
    api.delete(`/clients/${id}`)
}

// History API
export const historyApi = {
  list: (params?: { task_id?: string; client_id?: string }) =>
    api.get<ExecutionHistory[]>('/history', { params }),

  get: (id: string) =>
    api.get<ExecutionHistory>(`/history/${id}`)
}