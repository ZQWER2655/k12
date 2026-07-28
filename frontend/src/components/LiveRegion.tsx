/**
 * ARIA 实时播报区域（屏幕阅读器朗读）
 * - 通过 useAnnouncer().announce(msg, assertive?) 触发朗读
 * - 用于流式消息完成、答题得分、加载完成等动态内容的无障碍播报
 * - polite / assertive 两个独立 live region，均视觉隐藏（sr-only）
 */
import React, { createContext, useCallback, useContext, useRef, useState } from 'react'

interface AnnouncerValue {
  announce: (message: string, assertive?: boolean) => void
}

const AnnouncerContext = createContext<AnnouncerValue | null>(null)

export function LiveRegionProvider({ children }: { children: React.ReactNode }) {
  const [polite, setPolite] = useState('')
  const [assertive, setAssertive] = useState('')
  const timers = useRef<number[]>([])

  const announce = useCallback((message: string, assertiveMode = false) => {
    const setter = assertiveMode ? setAssertive : setPolite
    // 先清空再写入，确保相同文本也能被屏幕阅读器重新朗读
    setter('')
    const t = window.setTimeout(() => {
      setter(message)
      const t2 = window.setTimeout(() => setter(''), 1000)
      timers.current.push(t2)
    }, 60)
    timers.current.push(t)
  }, [])

  return (
    <AnnouncerContext.Provider value={{ announce }}>
      {children}
      <div className="sr-only" aria-live="polite" aria-atomic="true">
        {polite}
      </div>
      <div className="sr-only" aria-live="assertive" aria-atomic="true">
        {assertive}
      </div>
    </AnnouncerContext.Provider>
  )
}

/** 获取实时播报控制器；未包裹 Provider 时返回空操作实现 */
export function useAnnouncer(): AnnouncerValue {
  const ctx = useContext(AnnouncerContext)
  if (!ctx) return { announce: () => {} }
  return ctx
}
