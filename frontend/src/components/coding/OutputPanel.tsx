/**
 * 运行输出面板（终端风格，token 驱动）
 * - 展示 stdout / 错误 / 用时 / 内存；空态提示「运行」操作
 * - 错误用柔和 red，正文用 ink，标题用 grade 图标
 */
import React from 'react'
import { Terminal } from 'lucide-react'
import { cn } from '@/lib/cn'

export interface OutputPanelProps {
  output?: string
  error?: string
  timeUsed?: number
  memoryUsed?: number
  loading?: boolean
  className?: string
}

export default function OutputPanel({
  output,
  error,
  timeUsed,
  memoryUsed,
  loading,
  className,
}: OutputPanelProps) {
  const showMeta = typeof timeUsed === 'number' || typeof memoryUsed === 'number'
  return (
    <div className={cn('flex flex-col overflow-hidden rounded-lg border border-line bg-white', className)}>
      <div className="flex items-center justify-between border-b border-line bg-surface px-3 py-2">
        <span className="flex items-center gap-1.5 text-15 font-medium text-ink">
          <Terminal size={16} className="text-grade" />
          运行输出
        </span>
        {showMeta && (
          <span className="text-13 text-ink-sub">
            {typeof timeUsed === 'number' && `${timeUsed} ms`}
            {typeof timeUsed === 'number' && typeof memoryUsed === 'number' && ' · '}
            {typeof memoryUsed === 'number' && `${memoryUsed} KB`}
          </span>
        )}
      </div>
      <div className="flex-1 overflow-auto p-3 font-mono text-13 leading-relaxed">
        {loading ? (
          <span className="text-ink-sub">运行中...</span>
        ) : error ? (
          <pre className="whitespace-pre-wrap text-red-500">{error}</pre>
        ) : output ? (
          <pre className="whitespace-pre-wrap text-ink">{output}</pre>
        ) : (
          <span className="text-ink-sub">点击「运行」查看输出</span>
        )}
      </div>
    </div>
  )
}
