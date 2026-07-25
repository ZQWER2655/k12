/**
 * 全局消息提示组件（Toast）
 * - 通过 React Context 提供 useToast()：success / error / info / warning
 * - 通过 window 事件 'app:http-error' 接收来自 axios 拦截器的全局错误，解耦非 React 代码
 * - 区分 404 / 500 / 401 展示不同友好文案
 * - 顶部右侧滑入，framer-motion 动画，role=status 朗读；无 Emoji、无 Bot 图标
 */
import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react'
import { createPortal } from 'react-dom'
import { motion, AnimatePresence } from 'framer-motion'
import { CheckCircle2, AlertTriangle, Info, XCircle, X } from 'lucide-react'
import { cn } from '@/lib/cn'

export type ToastVariant = 'success' | 'error' | 'info' | 'warning'

export interface ToastItem {
  id: string
  variant: ToastVariant
  title: string
  description?: string
}

export interface HttpErrorDetail {
  status: number
  message?: string
}

/** 全局错误事件名（client.ts 拦截器派发，ToastProvider 监听） */
export const HTTP_ERROR_EVENT = 'app:http-error'

/** 将 HTTP 状态码映射为友好文案 */
export function describeHttpError(status: number, fallback?: string): { variant: ToastVariant; title: string; description: string } {
  switch (status) {
    case 401:
      return { variant: 'error', title: '登录已过期', description: '请重新登录后继续' }
    case 403:
      return { variant: 'error', title: '没有访问权限', description: '当前账号无权访问该内容' }
    case 404:
      return { variant: 'warning', title: '内容暂不可用', description: '请求的资源不存在或已下架' }
    case 408:
      return { variant: 'warning', title: '请求超时', description: '网络较慢，请稍后重试' }
    case 500:
    case 502:
    case 503:
    case 504:
      return { variant: 'error', title: '服务器开小差了', description: '服务暂时不可用，请稍后重试' }
    default:
      return {
        variant: 'error',
        title: '出错了',
        description: fallback || '请求失败，请稍后重试',
      }
  }
}

interface ToastContextValue {
  push: (toast: Omit<ToastItem, 'id'>) => string
  success: (title: string, description?: string) => string
  error: (title: string, description?: string) => string
  info: (title: string, description?: string) => string
  warning: (title: string, description?: string) => string
  dismiss: (id: string) => void
  notifyHttpError: (detail: HttpErrorDetail) => void
}

const ToastContext = createContext<ToastContextValue | null>(null)

const VARIANT_META: Record<ToastVariant, { icon: React.ReactNode; accent: string; live: 'polite' | 'assertive' }> = {
  success: { icon: <CheckCircle2 size={18} />, accent: 'text-emerald-500', live: 'polite' },
  error: { icon: <XCircle size={18} />, accent: 'text-red-500', live: 'assertive' },
  info: { icon: <Info size={18} />, accent: 'text-primary', live: 'polite' },
  warning: { icon: <AlertTriangle size={18} />, accent: 'text-amber-500', live: 'polite' },
}

let toastSeq = 0
const nextId = (): string => `toast-${Date.now()}-${++toastSeq}`

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<ToastItem[]>([])
  const timers = useRef<Map<string, number>>(new Map())

  const dismiss = useCallback((id: string) => {
    setItems((prev) => prev.filter((t) => t.id !== id))
    const handle = timers.current.get(id)
    if (handle) {
      window.clearTimeout(handle)
      timers.current.delete(id)
    }
  }, [])

  const push = useCallback(
    (toast: Omit<ToastItem, 'id'>) => {
      const id = nextId()
      setItems((prev) => [...prev, { ...toast, id }])
      const ttl = toast.variant === 'error' ? 6000 : 4000
      const handle = window.setTimeout(() => dismiss(id), ttl)
      timers.current.set(id, handle)
      return id
    },
    [dismiss],
  )

  const notifyHttpError = useCallback(
    (detail: HttpErrorDetail) => {
      const info = describeHttpError(detail.status, detail.message)
      push({ variant: info.variant, title: info.title, description: info.description })
    },
    [push],
  )

  const value = useMemo<ToastContextValue>(
    () => ({
      push,
      dismiss,
      notifyHttpError,
      success: (title, description) => push({ variant: 'success', title, description }),
      error: (title, description) => push({ variant: 'error', title, description }),
      info: (title, description) => push({ variant: 'info', title, description }),
      warning: (title, description) => push({ variant: 'warning', title, description }),
    }),
    [push, dismiss, notifyHttpError],
  )

  // 监听来自 axios 拦截器的全局错误事件
  useEffect(() => {
    const onHttpError = (e: Event) => {
      const detail = (e as CustomEvent<HttpErrorDetail>).detail
      if (detail && typeof detail.status === 'number') {
        notifyHttpError(detail)
      }
    }
    window.addEventListener(HTTP_ERROR_EVENT, onHttpError as EventListener)
    return () => window.removeEventListener(HTTP_ERROR_EVENT, onHttpError as EventListener)
  }, [notifyHttpError])

  return (
    <ToastContext.Provider value={value}>
      {children}
      {createPortal(
        <div
          className="pointer-events-none fixed right-4 top-4 z-[100] flex w-[min(92vw,360px)] flex-col gap-2"
          role="region"
          aria-label="通知消息"
        >
          <AnimatePresence initial={false}>
            {items.map((t) => {
              const meta = VARIANT_META[t.variant]
              return (
                <motion.div
                  key={t.id}
                  layout
                  initial={{ opacity: 0, x: 24, scale: 0.96 }}
                  animate={{ opacity: 1, x: 0, scale: 1 }}
                  exit={{ opacity: 0, x: 24, scale: 0.96 }}
                  transition={{ duration: 0.22, ease: [0.4, 0, 0.2, 1] }}
                  role={t.variant === 'error' ? 'alert' : 'status'}
                  aria-live={meta.live}
                  className="card-base pointer-events-auto flex items-start gap-3 px-4 py-3"
                >
                  <span className={cn('mt-0.5 shrink-0', meta.accent)}>{meta.icon}</span>
                  <div className="min-w-0 flex-1">
                    <p className="text-14 font-semibold text-ink">{t.title}</p>
                    {t.description && <p className="mt-0.5 text-13 text-ink-sub">{t.description}</p>}
                  </div>
                  <button
                    type="button"
                    onClick={() => dismiss(t.id)}
                    aria-label="关闭通知"
                    className="shrink-0 rounded-md p-1 text-ink-sub transition-colors hover:bg-surface hover:text-ink"
                  >
                    <X size={14} />
                  </button>
                </motion.div>
              )
            })}
          </AnimatePresence>
        </div>,
        document.body,
      )}
    </ToastContext.Provider>
  )
}

/** 在 React 组件中获取 Toast 控制器 */
export function useToast(): ToastContextValue {
  const ctx = useContext(ToastContext)
  if (!ctx) {
    // 容错：未包裹 Provider 时返回空操作实现，避免崩溃
    return {
      push: () => '',
      dismiss: () => {},
      notifyHttpError: () => {},
      success: () => '',
      error: () => '',
      info: () => '',
      warning: () => '',
    }
  }
  return ctx
}
