import axios from 'axios'

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '/api/v1',
  timeout: 30000,
  headers: {
    'Content-Type': 'application/json',
  },
})

/** 全局错误事件名（与 Toast.tsx 保持一致，避免循环依赖） */
const HTTP_ERROR_EVENT = 'app:http-error'

/** 同状态码短时去重，避免多接口并发失败时刷屏 */
const lastErrorAt: Record<number, number> = {}
const ERROR_COOLDOWN_MS = 2000

function emitHttpError(status: number, message?: string) {
  const now = Date.now()
  if (lastErrorAt[status] && now - lastErrorAt[status] < ERROR_COOLDOWN_MS) return
  lastErrorAt[status] = now
  window.dispatchEvent(
    new CustomEvent(HTTP_ERROR_EVENT, {
      detail: { status, message },
    }),
  )
}

api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('k12_ai_token')
    if (token) {
      config.headers.Authorization = `Bearer ${token}`
    }
    return config
  },
  (error) => {
    return Promise.reject(error)
  },
)

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error.response?.status
    const message =
      (error.response?.data &&
        (error.response.data.detail || error.response.data.message || error.response.data.error)) ||
      error.message

    if (status === 401) {
      const currentPath = window.location.pathname
      if (currentPath !== '/login' && currentPath !== '/register') {
        localStorage.removeItem('k12_ai_token')
        localStorage.removeItem('k12_ai_user')
        emitHttpError(401, typeof message === 'string' ? message : undefined)
        window.location.href = '/login'
        return Promise.reject(error)
      }
    }

    // 公共错误兜底：区分状态码派发全局友好提示
    if (typeof status === 'number' && status >= 400) {
      emitHttpError(status, typeof message === 'string' ? message : undefined)
    } else if (!status) {
      // 网络层错误（无响应）
      emitHttpError(0, '网络异常，请检查连接')
    }

    return Promise.reject(error)
  },
)

export default api