/**
 * 管理后台专用请求封装。
 *
 * 与用户端会话隔离：使用独立的 localStorage key（k12_admin_token / k12_admin_user）
 * 与独立 axios 实例，互不干扰。401 时跳转 /admin/login。
 */
import axios from 'axios'

export const ADMIN_TOKEN_KEY = 'k12_admin_token'
export const ADMIN_USER_KEY = 'k12_admin_user'

const adminHttp = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '/api/v1',
  timeout: 30000,
  headers: { 'Content-Type': 'application/json' },
})

adminHttp.interceptors.request.use((config) => {
  const token = localStorage.getItem(ADMIN_TOKEN_KEY)
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

adminHttp.interceptors.response.use(
  (res) => res,
  (error) => {
    const status = error.response?.status
    if (status === 401) {
      localStorage.removeItem(ADMIN_TOKEN_KEY)
      localStorage.removeItem(ADMIN_USER_KEY)
      if (window.location.pathname.startsWith('/admin') &&
          window.location.pathname !== '/admin/login') {
        window.location.href = '/admin/login'
      }
    }
    return Promise.reject(error)
  },
)

export function extractError(error: unknown, fallback = '操作失败'): string {
  const e = error as { response?: { data?: { detail?: string; message?: string } }; message?: string }
  return (
    e?.response?.data?.detail ||
    e?.response?.data?.message ||
    e?.message ||
    fallback
  )
}

// ---- 类型 ----
export interface AdminProfile {
  id: number
  username: string
  nickname?: string | null
  email?: string | null
  avatar?: string | null
  role: string
}

export interface AdminLoginResponse extends AdminProfile {
  access_token: string
  token_type: string
}

export interface SchemaField {
  name: string
  type: string
  nullable: boolean
  primary_key: boolean
  readonly: boolean
}

export interface ResourceSchema {
  name: string
  label: string
  primary_key: string
  fields: SchemaField[]
}

export interface PagedResult<T = Record<string, unknown>> {
  items: T[]
  total: number
  page: number
  page_size: number
  pages: number
}

export interface ErrorLog {
  id: number
  created_at: string | null
  user_id: number | null
  username: string | null
  method: string | null
  path: string | null
  status_code: number | null
  error_type: string | null
  summary: string | null
  traceback: string | null
}

export interface ListParams {
  q?: string
  page?: number
  page_size?: number
  sort?: string
  order?: 'asc' | 'desc'
}

// ---- 认证 ----
export const adminAuthApi = {
  login: (username: string, password: string) =>
    adminHttp.post<AdminLoginResponse>('/admin/login', { username, password }),
  me: () => adminHttp.get<AdminProfile>('/admin/me'),
}

// ---- 资源 CRUD ----
export const adminResourceApi = {
  schema: (resource: string) =>
    adminHttp.get<ResourceSchema>(`/admin/resources/${resource}/schema`),
  list: (resource: string, params: ListParams = {}) =>
    adminHttp.get<PagedResult>(`/admin/resources/${resource}`, { params }),
  get: (resource: string, id: string | number) =>
    adminHttp.get<Record<string, unknown>>(`/admin/resources/${resource}/${id}`),
  create: (resource: string, data: Record<string, unknown>) =>
    adminHttp.post<Record<string, unknown>>(`/admin/resources/${resource}`, data),
  update: (resource: string, id: string | number, data: Record<string, unknown>) =>
    adminHttp.put<Record<string, unknown>>(`/admin/resources/${resource}/${id}`, data),
  remove: (resource: string, id: string | number) =>
    adminHttp.delete(`/admin/resources/${resource}/${id}`),
}

// ---- 日志中心 ----
export const adminLogApi = {
  list: (params: { q?: string; status_code?: number; page?: number; page_size?: number } = {}) =>
    adminHttp.get<PagedResult<ErrorLog>>('/admin/logs', { params }),
  get: (id: number) => adminHttp.get<ErrorLog>(`/admin/logs/${id}`),
  stats: () => adminHttp.get<{ total: number; today: number }>('/admin/logs/stats'),
  remove: (id: number) => adminHttp.delete(`/admin/logs/${id}`),
  clear: () => adminHttp.post<{ success: boolean; deleted: number }>('/admin/logs/clear'),
}

// ---- 概览 ----
export interface DashboardStats {
  users: number
  conversations: number
  knowledge_points: number
  coding_exercises: number
  quizzes: number
  storybooks: number
  community_posts: number
  error_book_items: number
  error_logs: number
}

export const adminDashboardApi = {
  stats: () => adminHttp.get<DashboardStats>('/admin/dashboard/stats'),
}

// ---- 上传 ----
export const adminUploadApi = {
  upload: (file: File) => {
    const form = new FormData()
    form.append('file', file)
    return adminHttp.post<{ success: boolean; url: string; filename: string; size: number; kind: string }>(
      '/admin/upload',
      form,
      { headers: { 'Content-Type': 'multipart/form-data' } },
    )
  },
}

export default adminHttp
