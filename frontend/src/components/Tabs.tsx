/**
 * 选项卡（带 framer-motion 共享布局动画指示）
 * - pill 变体：选中项白色滑块随选中移动（layoutId 共享布局）
 * - underline 变体：选中项下划线随选中移动
 * - 跟随学段主题色（text-grade / bg-grade-soft）
 * - 仅用设计令牌
 */
import React, { useRef } from 'react'
import { motion } from 'framer-motion'
import { cn } from '@/lib/cn'

export interface TabItem {
  key: string
  label: React.ReactNode
  icon?: React.ReactNode
}

export interface TabsProps {
  items: TabItem[]
  activeKey: string
  onChange: (key: string) => void
  className?: string
  variant?: 'pill' | 'underline'
}

export default function Tabs({
  items,
  activeKey,
  onChange,
  className,
  variant = 'pill',
}: TabsProps) {
  const btnRefs = useRef<Array<HTMLButtonElement | null>>([])

  const focusAndSelect = (index: number) => {
    const clamped = (index + items.length) % items.length
    const key = items[clamped].key
    onChange(key)
    btnRefs.current[clamped]?.focus()
  }

  const onKeyDown = (e: React.KeyboardEvent) => {
    const currentIndex = items.findIndex((it) => it.key === activeKey)
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
      e.preventDefault()
      focusAndSelect(currentIndex + 1)
    } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
      e.preventDefault()
      focusAndSelect(currentIndex - 1)
    } else if (e.key === 'Home') {
      e.preventDefault()
      focusAndSelect(0)
    } else if (e.key === 'End') {
      e.preventDefault()
      focusAndSelect(items.length - 1)
    }
  }

  return (
    <div
      role="tablist"
      onKeyDown={onKeyDown}
      className={cn(
        'flex items-center gap-1',
        variant === 'pill' && 'rounded-lg bg-surface p-1',
        className,
      )}
    >
      {items.map((item, index) => {
        const active = item.key === activeKey
        return (
          <button
            key={item.key}
            ref={(el) => {
              btnRefs.current[index] = el
            }}
            type="button"
            role="tab"
            id={`tab-${item.key}`}
            aria-selected={active}
            aria-controls={item.key}
            tabIndex={active ? 0 : -1}
            onClick={() => onChange(item.key)}
            className={cn(
              'relative inline-flex h-9 items-center gap-1.5 rounded-lg px-3 text-13 font-medium transition-colors duration-200',
              active ? 'text-grade' : 'text-ink-sub hover:text-ink',
            )}
          >
            {active && (
              <motion.span
                layoutId="tab-active-indicator"
                className={cn(
                  'absolute',
                  variant === 'pill'
                    ? 'inset-0 rounded-lg bg-white shadow-soft'
                    : 'bottom-0 left-0 right-0 h-0.5 rounded-full bg-grade',
                )}
                transition={{ type: 'spring', stiffness: 400, damping: 32 }}
              />
            )}
            <span className="relative z-10 inline-flex items-center gap-1.5">
              {item.icon && <span className="inline-flex shrink-0">{item.icon}</span>}
              {item.label}
            </span>
          </button>
        )
      })}
    </div>
  )
}
