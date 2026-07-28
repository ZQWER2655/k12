/**
 * 加载占位组件（唯一真源）
 * - full：整屏居中加载（用于路由守卫 / 页面首屏）
 * - 默认：内联加载（用于局部加载）
 * - 旋转动画使用 framer-motion（不使用原生 CSS 动画）
 */
import React from 'react'
import { motion } from 'framer-motion'
import { Loader2 } from 'lucide-react'
import { cn } from '@/lib/cn'

export interface LoadingProps {
  full?: boolean
  label?: string
  className?: string
}

export default function Loading({
  full = false,
  label = '加载中…',
  className,
}: LoadingProps) {
  const content = (
    <div className={cn('flex flex-col items-center justify-center gap-3 text-ink-sub', className)}>
      <motion.span
        className="inline-flex"
        animate={{ rotate: 360 }}
        transition={{ repeat: Infinity, duration: 1, ease: 'linear' }}
      >
        <Loader2 size={28} className="text-primary" />
      </motion.span>
      <span className="text-13">{label}</span>
    </div>
  )

  if (full) {
    return <div className="flex min-h-screen items-center justify-center bg-surface">{content}</div>
  }
  return content
}
