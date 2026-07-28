/**
 * 极简短期内存缓存（仅前端运行时，不做持久化）
 * - 用于对话列表、习题列表等「离开页面再回来」场景，避免重复请求相同接口
 * - 带 TTL，过期自动失效
 */
type Entry = { value: unknown; expires: number }

const store = new Map<string, Entry>()

export function cacheGet<T>(key: string): T | undefined {
  const entry = store.get(key)
  if (!entry) return undefined
  if (entry.expires < Date.now()) {
    store.delete(key)
    return undefined
  }
  return entry.value as T
}

export function cacheSet<T>(key: string, value: T, ttlMs = 60000): void {
  store.set(key, { value, expires: Date.now() + ttlMs })
}

export function cacheClear(key?: string): void {
  if (key) store.delete(key)
  else store.clear()
}
