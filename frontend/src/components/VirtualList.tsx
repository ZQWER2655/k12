/**
 * 泛型虚拟列表（唯一真源）
 * - 长列表性能优化：仅渲染可视区域 + overscan 缓冲
 * - 两种模式：
 *   1) 定高模式：传 itemHeight，所有项等高（默认，向后兼容）
 *   2) 动态高度模式：传 getItemHeight / estimatedItemHeight，渲染后实测真实高度并缓存，
 *      适用于聊天消息等不定高场景（避免白屏错位）
 * - 通过 scrollToBottomRef 暴露「滚动到底部」命令，供流式聊天自动贴底
 * - 容器仅用令牌化 class，滚动区域使用原生 overflow
 */
import React, { useCallback, useReducer, useRef, useState } from 'react'
import { cn } from '@/lib/cn'

export interface VirtualListProps<T> {
  items: T[]
  itemHeight?: number
  /** 动态高度模式下每项的高度预估（实测后会覆盖） */
  getItemHeight?: (item: T, index: number) => number
  estimatedItemHeight?: number
  height: number
  renderItem: (item: T, index: number) => React.ReactNode
  overscan?: number
  className?: string
  getItemKey?: (item: T, index: number) => React.Key
  onScroll?: (e: React.UIEvent<HTMLDivElement>) => void
  /** 外部传入的 ref，组件会写入一个滚到底部的函数 */
  scrollToBottomRef?: React.MutableRefObject<(() => void) | null>
}

export default function VirtualList<T>({
  items,
  itemHeight,
  getItemHeight,
  estimatedItemHeight,
  height,
  renderItem,
  overscan = 4,
  className,
  getItemKey,
  onScroll,
  scrollToBottomRef,
}: VirtualListProps<T>) {
  const [scrollTop, setScrollTop] = useState(0)
  const [, force] = useReducer((x: number) => x + 1, 0)
  const heights = useRef<Map<React.Key, number>>(new Map())
  const containerRef = useRef<HTMLDivElement>(null)

  const getKey = useCallback(
    (item: T, index: number) => (getItemKey ? getItemKey(item, index) : index),
    [getItemKey],
  )
  const estimate = useCallback(
    (item: T, index: number) => {
      const k = getKey(item, index)
      const measured = heights.current.get(k)
      if (measured) return measured
      if (getItemHeight) return getItemHeight(item, index)
      return estimatedItemHeight ?? itemHeight ?? 80
    },
    [getItemHeight, estimatedItemHeight, itemHeight, getKey],
  )

  const n = items.length
  const offsets = new Array<number>(n + 1)
  offsets[0] = 0
  for (let i = 0; i < n; i++) offsets[i + 1] = offsets[i] + estimate(items[i], i)
  const total = offsets[n]

  const unit = itemHeight ?? estimatedItemHeight ?? 80
  const overscanPx = overscan * unit
  let start = 0
  while (start < n && offsets[start + 1] <= scrollTop - overscanPx) start++
  let end = start
  while (end < n && offsets[end] < scrollTop + height + overscanPx) end++
  const visible = items.slice(start, end)

  const measureRef = useCallback(
    (el: HTMLDivElement | null, index: number) => {
      if (!el) return
      const h = el.offsetHeight
      const k = getKey(items[index], index)
      if (Math.abs((heights.current.get(k) ?? -1) - h) > 0.5) {
        heights.current.set(k, h)
        force()
      }
    },
    [getKey, items],
  )

  // 暴露「滚动到底部」命令
  useScrollToBottom(containerRef, scrollToBottomRef)

  return (
    <div
      ref={containerRef}
      className={cn('relative overflow-y-auto', className)}
      style={{ height }}
      onScroll={(e) => {
        setScrollTop(e.currentTarget.scrollTop)
        onScroll?.(e)
      }}
      role="list"
    >
      <div style={{ height: total, position: 'relative' }}>
        {visible.map((item, i) => {
          const index = start + i
          return (
            <div
              key={getKey(item, index)}
              ref={(el) => measureRef(el, index)}
              role="listitem"
              style={{ position: 'absolute', top: offsets[index], left: 0, right: 0 }}
            >
              {renderItem(item, index)}
            </div>
          )
        })}
      </div>
    </div>
  )
}

/** 将容器滚到底部的命令写入外部 ref（仅在挂载/卸载时绑定一次） */
function useScrollToBottom(
  containerRef: React.MutableRefObject<HTMLDivElement | null>,
  scrollToBottomRef?: React.MutableRefObject<(() => void) | null>,
) {
  React.useEffect(() => {
    if (!scrollToBottomRef) return
    scrollToBottomRef.current = () => {
      const el = containerRef.current
      if (el) el.scrollTop = el.scrollHeight
    }
    return () => {
      scrollToBottomRef.current = null
    }
  }, [containerRef, scrollToBottomRef])
}
