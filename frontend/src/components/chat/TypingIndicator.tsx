/**
 * 输入中指示（三个跳动圆点）
 * - framer-motion 循环动效（opacity + y），禁止原生 CSS 动画
 */
import React from 'react'
import { motion } from 'framer-motion'
import { cn } from '@/lib/cn'

export interface TypingIndicatorProps {
  className?: string
}

export default function TypingIndicator({ className }: TypingIndicatorProps) {
  return (
    <div className={cn('flex items-center gap-1.5', className)} aria-label="正在输入">
      {[0, 1, 2].map((i) => (
        <motion.span
          key={i}
          className="h-2 w-2 rounded-full bg-ink-sub"
          animate={{ opacity: [0.3, 1, 0.3], y: [0, -3, 0] }}
          transition={{ duration: 0.9, repeat: Infinity, delay: i * 0.15, ease: 'easeInOut' }}
        />
      ))}
    </div>
  )
}
