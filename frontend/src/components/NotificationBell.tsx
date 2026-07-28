/**
 * 通知铃铛（lucide Bell 线性图标 + 未读角标 + 下拉面板）
 * - 下拉面板使用 framer-motion AnimatePresence 展开/收起
 * - 未读项使用学段主题色浅底标识
 * - 仅用 lucide 线性图标，全程无 Emoji、无 Bot 图标
 */
import React, { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Bell, Check } from 'lucide-react'
import { cn } from '@/lib/cn'

export interface NotificationItem {
  id: string
  title: string
  desc?: string
  time?: string
  read?: boolean
}

export interface NotificationBellProps {
  items: NotificationItem[]
  onMarkRead?: (id: string) => void
  onClearAll?: () => void
  className?: string
  max?: number
}

export default function NotificationBell({
  items,
  onMarkRead,
  onClearAll,
  className,
  max = 6,
}: NotificationBellProps) {
  const [open, setOpen] = useState(false)
  const unread = items.filter((item) => !item.read).length

  return (
    <div className={cn('relative', className)}>
      <button
        type="button"
        aria-label="通知"
        aria-expanded={open}
        onClick={() => setOpen((prev) => !prev)}
        className="relative flex h-10 w-10 items-center justify-center rounded-lg text-ink-sub transition-colors duration-200 hover:bg-surface hover:text-ink"
      >
        <Bell size={20} />
        {unread > 0 && (
          <span className="absolute right-1.5 top-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-primary px-1 text-[10px] font-semibold text-white">
            {unread > 99 ? '99+' : unread}
          </span>
        )}
      </button>

      <AnimatePresence>
        {open && (
          <>
            <div className="fixed inset-0 z-40" onClick={() => setOpen(false)} aria-hidden="true" />
            <motion.div
              initial={{ opacity: 0, y: -8, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -8, scale: 0.98 }}
              transition={{ duration: 0.18, ease: [0.4, 0, 0.2, 1] }}
              className="card-base absolute right-0 top-12 z-50 w-80 overflow-hidden p-0"
            >
              <div className="flex items-center justify-between border-b border-line px-card-x py-3">
                <span className="text-15 font-semibold text-ink">通知</span>
                {items.length > 0 && (
                  <button
                    type="button"
                    onClick={onClearAll}
                    className="inline-flex items-center gap-1 text-13 text-ink-sub transition-colors duration-200 hover:text-ink"
                  >
                    <Check size={14} />
                    全部已读
                  </button>
                )}
              </div>
              <div className="max-h-80 overflow-y-auto">
                {items.length === 0 ? (
                  <div className="px-card-x py-8 text-center text-13 text-ink-sub">暂无通知</div>
                ) : (
                  items.slice(0, max).map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => onMarkRead?.(item.id)}
                      className={cn(
                        'flex w-full items-start gap-3 border-b border-line px-card-x py-3 text-left transition-colors duration-200 last:border-b-0 hover:bg-surface',
                        !item.read && 'bg-grade-soft',
                      )}
                    >
                      <div className="flex-1">
                        <div className="flex items-center gap-2">
                          <span
                            className={cn(
                              'text-15 font-medium',
                              !item.read ? 'text-ink' : 'text-ink-sub',
                            )}
                          >
                            {item.title}
                          </span>
                          {!item.read && <span className="h-2 w-2 shrink-0 rounded-full bg-primary" />}
                        </div>
                        {item.desc && <p className="mt-0.5 text-13 text-ink-sub">{item.desc}</p>}
                        {item.time && <span className="mt-1 block text-13 text-ink-sub">{item.time}</span>}
                      </div>
                    </button>
                  ))
                )}
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  )
}
