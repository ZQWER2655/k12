/**
 * 对话列表（左侧 280px 栏）
 * - 选中项学段色浅底；hover 显示删除按钮
 * - 加载骨架用 shimmer 动画（token 驱动）；空态用 Empty 组件
 * - framer-motion 列表项滑入 / 退出
 */
import React, { memo } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { MessageSquare, Trash2 } from 'lucide-react'
import type { Conversation } from '@/api/chat'
import { cn } from '@/lib/cn'
import Empty from '@/components/Empty'

/**
 * 会话预览去 Markdown 标记：
 * last_message 存的是 AI 回答原文（含 ###、**、- 等标记），
 * 侧边栏一行预览直接展示会显得"没有排版"，这里剥掉标记只留纯文本。
 */
function stripMarkdown(text: string): string {
  return text
    .replace(/```[\s\S]*?```/g, '[代码]')
    .replace(/`([^`]*)`/g, '$1')
    .replace(/^#{1,6}\s*/gm, '')
    .replace(/\*\*([^*]+)\*\*/g, '$1')
    .replace(/\*([^*]+)\*/g, '$1')
    .replace(/^>\s*/gm, '')
    .replace(/^[-*+]\s+/gm, '')
    .replace(/^\d+\.\s+/gm, '')
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/\s+/g, ' ')
    .trim()
}

export interface ConversationListProps {
  conversations: Conversation[]
  activeId?: number
  onSelect: (id: number) => void
  onDelete?: (id: number) => void
  loading?: boolean
}

function ConversationListBase({
  conversations,
  activeId,
  onSelect,
  onDelete,
  loading,
}: ConversationListProps) {
  if (loading && conversations.length === 0) {
    return (
      <div className="space-y-2 p-2">
        {Array.from({ length: 5 }).map((_, i) => (
          <div
            key={i}
            className="h-14 rounded-lg bg-gradient-to-r from-line via-surface to-line bg-[length:200%_100%] animate-shimmer"
          />
        ))}
      </div>
    )
  }
  if (conversations.length === 0) {
    return (
      <Empty
        icon={<MessageSquare />}
        title="还没有对话"
        description="开始第一段对话，和 AI 一起探索吧"
      />
    )
  }
  return (
    <div className="flex flex-col gap-1 p-2">
      <AnimatePresence initial={false}>
        {conversations.map((conv) => {
          const active = conv.id === activeId
          return (
            <motion.div
              key={conv.id}
              layout
              initial={{ opacity: 0, x: -8 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -8 }}
              transition={{ duration: 0.2 }}
              className={cn(
                'group relative flex cursor-pointer items-center gap-2 rounded-lg px-3 py-2.5 transition-colors duration-200',
                active ? 'bg-grade-soft text-grade' : 'text-ink hover:bg-surface',
              )}
              onClick={() => onSelect(conv.id)}
            >
              <MessageSquare size={16} className="shrink-0" />
              <div className="min-w-0 flex-1">
                <div className={cn('truncate text-15 font-medium', active ? 'text-grade' : 'text-ink')}>
                  {conv.title}
                </div>
                <div className="truncate text-13 text-ink-sub">{stripMarkdown(conv.last_message || '')}</div>
              </div>
              {onDelete && (
                <button
                  type="button"
                  aria-label="删除对话"
                  onClick={(e) => {
                    e.stopPropagation()
                    onDelete(conv.id)
                  }}
                  className="shrink-0 rounded-md p-1 text-ink-sub opacity-0 transition-opacity duration-200 hover:bg-white hover:text-red-500 group-hover:opacity-100"
                >
                  <Trash2 size={14} />
                </button>
              )}
            </motion.div>
          )
        })}
      </AnimatePresence>
    </div>
  )
}

export default memo(ConversationListBase)
