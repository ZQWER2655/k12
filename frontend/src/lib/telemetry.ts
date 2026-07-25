/**
 * 最小化的前端可观测埋点（仅供 launcher 控制台轨迹使用）。
 *
 * 设计约束：
 *  - 不改动任何 UI 布局、页面路由、文案与业务逻辑；
 *  - 仅做只读监听（全局 click + history 路由变化）并异步上报到后端 /api/v1/telemetry；
 *  - 上报使用 sendBeacon / keepalive，失败静默忽略，绝不阻塞或影响交互；
 *  - 上报本身不触发自身的 USER_ACTION / NAVIGATION（程序化请求，无 DOM 点击、无 pushState）。
 */

const BASE: string = (import.meta.env.VITE_API_URL as string | undefined) || '/api/v1'

function report(type: string, detail: string): void {
  try {
    const body = JSON.stringify({
      type,
      detail: detail.slice(0, 200),
      path: window.location.pathname + window.location.search,
      t: Date.now(),
    })
    const url = `${BASE}/telemetry`
    const blob = new Blob([body], { type: 'application/json' })
    // sendBeacon 在页面卸载时也能送达；不可用时回退到 keepalive fetch
    if (typeof navigator.sendBeacon === 'function') {
      const ok = navigator.sendBeacon(url, blob)
      if (ok) return
    }
    void fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body,
      keepalive: true,
    }).catch(() => {})
  } catch {
    /* 上报失败不影响业务 */
  }
}

let lastNav = ''

export function initTelemetry(): void {
  // —— NAVIGATION：监听 BrowserRouter（history API）的路由跳转 ——
  const reportNav = (): void => {
    const p = window.location.pathname
    if (p === lastNav) return
    lastNav = p
    report('NAVIGATION', `-> ${p}`)
  }

  const origPush = history.pushState.bind(history) as (...args: any[]) => void
  const origReplace = history.replaceState.bind(history) as (...args: any[]) => void
  history.pushState = function (...args: any[]): void {
    origPush(...args)
    reportNav()
  } as typeof history.pushState
  history.replaceState = function (...args: any[]): void {
    origReplace(...args)
    reportNav()
  } as typeof history.replaceState
  window.addEventListener('popstate', reportNav)
  // 记录首屏路由
  reportNav()

  // —— USER_ACTION：捕获按钮 / 链接 / 可点击元素的点击 ——
  document.addEventListener(
    'click',
    (e: MouseEvent) => {
      const target = (e.target as HTMLElement | null)?.closest(
        'button, a, [role="button"], [data-telemetry]',
      ) as HTMLElement | null
      if (!target) return
      const label =
        target.getAttribute('aria-label') ||
        target.textContent ||
        target.getAttribute('title') ||
        target.tagName
      const text = (typeof label === 'string' ? label : target.tagName)
        .trim()
        .replace(/\s+/g, ' ')
      if (text) {
        report('USER_ACTION', `click: ${text.slice(0, 120)}`)
      }
    },
    true,
  )
}
