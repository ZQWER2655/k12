/**
 * 对话输入区（自适应高度文本框 + 发送 / 停止）
 * - Enter 发送、Shift+Enter 换行
 * - 聚焦态 border 学段主色 + shadow-hover（token 驱动）
 * - 发送按钮用 .btn-base；生成中显示停止按钮（Square 图标）
 */
import React from 'react'
import { motion } from 'framer-motion'
import { Send, Square } from 'lucide-react'
import { cn } from '@/lib/cn'

export interface ChatInputProps {
  value: string
  onChange: (value: string) => void
  onSend: () => void
  onStop?: () => void
  disabled?: boolean
  loading?: boolean
  placeholder?: string
}

export default function ChatInput({
  value,
  onChange,
  onSend,
  onStop,
  disabled,
  loading,
  placeholder = '输入你的问题，Enter 发送，Shift + Enter 换行',
}: ChatInputProps) {
  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      if (!disabled && !loading && value.trim()) onSend()
    }
  }

  const canSend = !disabled && !loading && value.trim().length > 0

  return (
    <div className="flex items-end gap-2 rounded-lg border border-line bg-white p-2 shadow-soft transition-all duration-200 focus-within:border-primary focus-within:shadow-hover">
      <textarea
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={handleKeyDown}
        placeholder={placeholder}
        rows={1}
        className="max-h-32 min-h-[44px] flex-1 resize-none bg-transparent px-2 py-2 text-15 text-ink outline-none placeholder:text-ink-sub"
      />
      {loading && onStop ? (
        <motion.button
          type="button"
          onClick={onStop}
          whileTap={{ scale: 0.95 }}
          aria-label="停止生成"
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-surface text-ink-sub transition-colors duration-200 hover:text-ink"
        >
          <Square size={18} />
        </motion.button>
      ) : (
        <motion.button
          type="button"
          onClick={onSend}
          disabled={!canSend}
          whileHover={canSend ? { scale: 1.03 } : undefined}
          whileTap={canSend ? { scale: 0.97 } : undefined}
          aria-label="发送"
          className={cn(
            'btn-base w-11 shrink-0 px-0 bg-primary text-white',
            !canSend && 'cursor-not-allowed opacity-50',
          )}
        >
          <Send size={18} />
        </motion.button>
      )}
    </div>
  )
}
